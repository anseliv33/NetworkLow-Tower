"""
Exporta una cinemática de fallo (blender/fallos/Capa_N_Fallo.blend) a GLB para el sitio.

Uso (desde la raíz del repositorio):

    blender -b blender/fallos/Capa_3_Fallo.blend --python blender/export_fallos.py -- public/assets/models/fallos/capa-3-fallo.glb

o las siete de una vez:  npm run export:fallos  (busca Blender en el PATH o en BLENDER).

El archivo .blend NO se modifica: todo se hace en memoria y Blender se cierra sin guardar.

glTF no guarda algunas cosas que usan estas escenas, así que antes de exportar se "hornean":

  * Cámara con restricción Track To → se convierte en claves de posición/rotación por cuadro.
  * Textos HUD hijos de la cámara → animación en coordenadas de mundo (el exportador no
    corrige bien las claves de los hijos de una cámara y quedarían acostados).
  * Lente / escala ortográfica animadas y visibilidad animada (hide_render) → glTF no las anima
    (three.js no lee KHR_animation_pointer). Se muestrean por cuadro y se guardan como datos
    extra (`extras`, que three.js deja en `object.userData`):
        cámara:  userData.fallo_cam  = { fps, start, end, aspect, ortho, p11: [...] }
        objeto:  userData.fallo_vis  = [[cuadro, 0|1], ...]   (cambios de visibilidad)
    src/ui/failCinematic.js los aplica en cada cuadro.
  * Curva deformada por un modificador Hook (cable de la capa 1) → malla con shape keys
    (una cada pocos cuadros) cuyos pesos se animan; glTF lo exporta como morph targets.

La animación se exporta en modo SCENE: un solo clip con toda la línea de tiempo.
"""

import json
import os
import sys

import bpy

STEP_DEFORM = 4  # cuadros entre shape keys al hornear deformaciones


def channelbag(obj):
    ad = obj.animation_data
    if not ad or not ad.action or not ad.action_slot:
        return None
    for layer in ad.action.layers:
        for strip in layer.strips:
            cb = strip.channelbag(ad.action_slot)
            if cb:
                return cb
    return None


def fcurve(obj, path):
    cb = channelbag(obj)
    if not cb:
        return None
    return next((fc for fc in cb.fcurves if fc.data_path == path), None)


def bake_camera_children(scene):
    """
    Textos HUD hijos de la cámara (capas 2 y 3) → animación en coordenadas de mundo, sin padre.
    El exportador glTF gira el nodo de la cámara para pasar a +Y arriba y compensa a sus hijos
    solo en reposo, no en sus claves: un HUD animado terminaría acostado en el suelo.
    """
    cam = scene.camera
    kids = [o for o in cam.children if o.animation_data and o.animation_data.action]
    still = [o for o in cam.children if o not in kids]
    if not cam.children:
        return
    for o in still:  # sin animación propia: igual siguen a la cámara, se hornean también
        o.animation_data_create()
    _bake(scene, kids + still, clear_parents=True)
    print(f'[fallos] HUD de la cámara horneado en mundo: {len(kids + still)} objetos')


def _bake(scene, objs, clear_constraints=False, clear_parents=False):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.hide_viewport = False  # select_set() falla en objetos desactivados en el visor
        o.hide_set(False)
        o.hide_select = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.nla.bake(
        frame_start=scene.frame_start,
        frame_end=scene.frame_end,
        only_selected=True,
        visual_keying=True,
        clear_constraints=clear_constraints,
        clear_parents=clear_parents,
        use_current_action=True,
        bake_types={'OBJECT'},
        channel_types={'LOCATION', 'ROTATION', 'SCALE'},
    )


def bake_constrained(scene):
    """Objetos con restricciones (la cámara con Track To) → claves visuales por cuadro."""
    objs = [o for o in scene.objects if o.constraints]
    if not objs:
        return
    _bake(scene, objs, clear_constraints=True)
    print(f'[fallos] horneado: {[o.name for o in objs]}')


def sample_camera(scene):
    """Proyección de la cámara activa por cuadro (lente u ortho_scale animados)."""
    cam = scene.camera
    rx, ry = scene.render.resolution_x, scene.render.resolution_y
    p11, shift = [], []
    for f in range(scene.frame_start, scene.frame_end + 1):
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        m = cam.evaluated_get(dg).calc_matrix_camera(dg, x=rx, y=ry)
        p11.append(round(m[1][1], 5))
        # Desplazamiento de lente (shift X/Y): términos [0][2], [1][2] (perspectiva) o
        # [0][3], [1][3] (ortográfica) de la matriz de proyección.
        shift.append([round(m[0][2], 5), round(m[1][2], 5), round(m[0][3], 5), round(m[1][3], 5)])
    bg = [0.02, 0.03, 0.06]
    if scene.world and scene.world.node_tree:
        node = next((n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
        if node and not node.inputs[0].is_linked:
            k = node.inputs[1].default_value
            bg = [round(c * k, 5) for c in node.inputs[0].default_value[:3]]
    cam['fallo_cam'] = json.dumps({
        'bg': bg,  # color lineal del fondo (World) visto por la cámara
        'fps': scene.render.fps / scene.render.fps_base,
        'start': scene.frame_start,
        'end': scene.frame_end,
        'aspect': rx / ry,
        'ortho': cam.data.type == 'ORTHO',
        # perspectiva: p11 = 1 / tan(fovY/2) · ortográfica: p11 = 1 / (alto/2)
        'p11': p11,
        'shift': shift if any(any(v) for v in shift) else None,
    })


def sample_visibility(scene):
    """hide_render animado → lista de cambios [[cuadro, visible], ...]."""
    n = 0
    for o in scene.objects:
        fc = fcurve(o, 'hide_render')
        if not fc and not o.hide_render:
            continue
        changes, last = [], None
        for f in range(scene.frame_start, scene.frame_end + 1):
            visible = 0 if (fc.evaluate(f) >= 0.5 if fc else o.hide_render) else 1
            if visible != last:
                changes.append([f, visible])
                last = visible
        o['fallo_vis'] = json.dumps(changes)
        o.hide_render = False  # que el exportador lo incluya; la visibilidad la maneja el sitio
        n += 1
    print(f'[fallos] visibilidad animada: {n} objetos')


def bake_deform(scene):
    """Curvas/mallas con Hook (u otra deformación animada) → malla con shape keys animadas."""
    deforming = {'HOOK', 'ARMATURE', 'LATTICE', 'CURVE'}
    targets = [o for o in scene.objects if any(m.type in deforming for m in o.modifiers)]
    for src in targets:
        frames = list(range(scene.frame_start, scene.frame_end + 1, STEP_DEFORM))
        if frames[-1] != scene.frame_end:
            frames.append(scene.frame_end)
        shapes = []
        for f in frames:
            scene.frame_set(f)
            dg = bpy.context.evaluated_depsgraph_get()
            ev = src.evaluated_get(dg)
            mesh = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
            shapes.append((f, mesh))
        base = shapes[0][1]
        counts = {len(m.vertices) for _, m in shapes}
        if len(counts) != 1:
            print(f'[fallos] AVISO: {src.name} cambia de número de vértices, no se hornea')
            continue

        # Mientras la forma no cambia, basta con una clave al principio y otra al final del
        # tramo quieto (así la interpolación lineal no empieza a moverse antes de tiempo).
        def same(a, b):
            return all((va.co - vb.co).length < 1e-4 for va, vb in zip(a.vertices, b.vertices))

        moving = [i > 0 and not same(shapes[i - 1][1], shapes[i][1]) for i in range(len(shapes))]
        shapes = [
            s for i, s in enumerate(shapes)
            if i in (0, len(shapes) - 1) or moving[i] or moving[i + 1]
        ]
        scene.frame_set(scene.frame_start)
        dst = bpy.data.objects.new(src.name, base)
        for col in src.users_collection:
            col.objects.link(dst)
        dst.parent = src.parent
        dst.matrix_parent_inverse = src.matrix_parent_inverse.copy()
        dst.matrix_basis = src.matrix_basis.copy()
        for slot_i, slot in enumerate(src.material_slots):
            if slot_i < len(base.materials):
                base.materials[slot_i] = slot.material
        dst.shape_key_add(name='Basis', from_mix=False)
        keys = []
        for i, (f, mesh) in enumerate(shapes):
            kb = dst.shape_key_add(name=f'f{f}', from_mix=False)
            for v, mv in zip(kb.data, mesh.vertices):
                v.co = mv.co
            keys.append((f, kb))
        # Pesos: cada clave vale 1 en su cuadro y 0 en los vecinos (interpolación lineal).
        for i, (f, kb) in enumerate(keys):
            pts = []
            if i > 0:
                pts.append((keys[i - 1][0], 0.0))
            pts.append((f, 1.0))
            if i < len(keys) - 1:
                pts.append((keys[i + 1][0], 0.0))
            for pf, val in pts:
                kb.value = val
                kb.keyframe_insert('value', frame=pf)
        ak = dst.data.shape_keys.animation_data.action
        cb = ak.layers[0].strips[0].channelbag(dst.data.shape_keys.animation_data.action_slot)
        for fc in cb.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'
        name = src.name
        bpy.data.objects.remove(src)
        dst.name = name
        print(f'[fallos] deformación horneada: {name} ({len(keys)} shape keys, {len(base.vertices)} vértices)')


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if not argv:
        raise SystemExit('Falta la ruta de salida: ... --python export_fallos.py -- salida.glb')
    out = os.path.abspath(argv[0])
    os.makedirs(os.path.dirname(out), exist_ok=True)

    scene = bpy.context.scene
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')

    bake_deform(scene)
    sample_camera(scene)
    sample_visibility(scene)
    bake_camera_children(scene)  # antes que la cámara: usa su movimiento con restricciones
    bake_constrained(scene)
    scene.frame_set(scene.frame_start)

    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format='GLB',
        export_yup=True,
        export_apply=True,  # biseles y normales ponderadas, como se ven en el render
        export_extras=True,  # fallo_cam / fallo_vis
        export_cameras=True,
        export_lights=True,
        # Vatios de Blender → intensidad sin el factor 683 lm/W: three.js (como EEVEE) trabaja
        # en unidades de pantalla; con el modo físico por defecto las luces salen ~700× más fuertes.
        export_import_convert_lighting_mode='COMPAT',
        export_animations=True,
        export_animation_mode='SCENE',
        export_frame_range=True,
        export_force_sampling=True,
        export_morph=True,
        export_morph_animation=True,
        # Los textos 3D y biseles pesan: Draco los reduce ~10× (el sitio ya trae el decodificador).
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f'[fallos] exportado {out} ({os.path.getsize(out) // 1024} KB)')


main()
