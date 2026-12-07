/**
 * Contenido educativo de las 7 capas del Modelo OSI.
 *
 * Cada objeto alimenta:
 *  - el panel lateral de la sección #/capa/N (ui/layerPanel.js)
 *  - el color y la etiqueta del piso en la torre 3D (scene/placeholders.js)
 *  - el encabezado que la cápsula agrega/quita en #/transmision (ui/transmission.js)
 *
 * Fuente: Anteproyecto "NetworkLow Tower" (Grupo 5), sección "Distribución de la torre".
 */
export const LAYERS = [
  {
    number: 7,
    slug: 'aplicacion',
    name: 'Aplicación',
    color: '#e5484d',
    pdu: 'Datos',
    header: 'HTTP',
    summary:
      'Es la capa más cercana al usuario. Ofrece servicios de red a las aplicaciones, como la navegación web, el correo o la transferencia de archivos.',
    devices: ['Servidor web', 'Navegador del usuario emisor'],
    protocols: ['HTTP/HTTPS', 'DNS', 'SMTP', 'FTP'],
    scenarios: {
      success: {
        title: 'HTTP 200 OK',
        description: 'El servidor responde satisfactoriamente a la solicitud.',
        explanation:
          'El cliente envía una petición (por ejemplo GET /index.html). El servidor encuentra el recurso y responde con el código de estado 200, que indica éxito, junto con el contenido solicitado.',
      },
      fail: {
        title: 'HTTP 404 / 500',
        description: 'Recurso no encontrado o error interno del servidor.',
        explanation:
          'Un 404 indica que la ruta solicitada no existe en el servidor (error del lado del cliente, familia 4xx). Un 500 indica que el servidor falló al procesar la petición (familia 5xx). En ambos casos la comunicación de red funcionó: el fallo está en la aplicación.',
      },
    },
  },
  {
    number: 6,
    slug: 'presentacion',
    name: 'Presentación',
    color: '#f76b15',
    pdu: 'Datos',
    header: 'TLS',
    summary:
      'Traduce, cifra y comprime los datos para que el receptor los interprete correctamente. Aquí se protege la información antes de enviarla.',
    devices: ['Módulo de cifrado TLS'],
    protocols: ['TLS/SSL', 'JPEG, PNG', 'UTF-8, ASCII'],
    scenarios: {
      success: {
        title: 'Negociación TLS correcta',
        description: 'Se establece el cifrado y los datos quedan protegidos.',
        explanation:
          'Cliente y servidor acuerdan versión y algoritmos (handshake). El cliente valida el certificado digital del servidor y ambos derivan una clave de sesión con la que cifran los datos.',
      },
      fail: {
        title: 'Certificado inválido',
        description: 'El certificado digital no es válido y se impide la conexión segura.',
        explanation:
          'Si el certificado está vencido, fue emitido para otro dominio o no está firmado por una autoridad de confianza, el cliente aborta el handshake. Sin cifrado acordado, los datos no se envían.',
      },
    },
  },
  {
    number: 5,
    slug: 'sesion',
    name: 'Sesión',
    color: '#ffc53d',
    pdu: 'Datos',
    header: 'SES',
    summary:
      'Establece, mantiene y finaliza las sesiones de comunicación entre dos dispositivos, controlando el diálogo entre ellos.',
    devices: ['Túnel de sesión'],
    protocols: ['NetBIOS', 'RPC', 'Sesiones de aplicación'],
    scenarios: {
      success: {
        title: 'Sesión establecida',
        description: 'Se establece correctamente una sesión entre los dispositivos.',
        explanation:
          'Ambos extremos acuerdan abrir un diálogo, sincronizan su estado y mantienen la sesión activa mientras intercambian información.',
      },
      fail: {
        title: 'Tiempo de espera excedido',
        description: 'La sesión expira por inactividad o falta de respuesta.',
        explanation:
          'Si un extremo no responde dentro del tiempo límite (timeout), la sesión se cierra para liberar recursos. Para continuar hay que establecer una nueva sesión.',
      },
    },
  },
  {
    number: 4,
    slug: 'transporte',
    name: 'Transporte',
    color: '#46a758',
    pdu: 'Segmento',
    header: 'TCP',
    summary:
      'Garantiza la comunicación extremo a extremo: divide los datos en segmentos, los numera, controla el flujo y retransmite lo que se pierde.',
    devices: ['Segmento TCP', 'Firewall (filtra puertos)'],
    protocols: ['TCP', 'UDP'],
    scenarios: {
      success: {
        title: 'Three-way handshake',
        description: 'Conexión establecida con el intercambio SYN, SYN-ACK y ACK.',
        explanation:
          'El cliente envía SYN, el servidor responde SYN-ACK y el cliente confirma con ACK. A partir de ahí ambos conocen los números de secuencia y pueden transmitir de forma confiable.',
      },
      fail: {
        title: 'Puerto cerrado / retransmisión',
        description: 'El puerto destino está cerrado o se pierden segmentos.',
        explanation:
          'Si nadie escucha en el puerto, el servidor responde RST y la conexión se rechaza. Si un segmento se pierde, el emisor no recibe el ACK y lo retransmite al vencer su temporizador.',
      },
    },
  },
  {
    number: 3,
    slug: 'red',
    name: 'Red',
    color: '#0090ff',
    pdu: 'Paquete',
    header: 'IP',
    summary:
      'Se encarga del direccionamiento lógico (direcciones IP) y del encaminamiento de los paquetes entre redes distintas.',
    devices: ['Router', 'Firewall con compuerta de control'],
    protocols: ['IPv4/IPv6', 'ICMP', 'OSPF, BGP'],
    note:
      'El firewall se muestra como un dispositivo de seguridad que filtra tráfico de las capas 3 y 4; no es una capa independiente del Modelo OSI.',
    scenarios: {
      success: {
        title: 'Ruta encontrada',
        description: 'El router encuentra una ruta válida y reenvía el paquete.',
        explanation:
          'El router consulta su tabla de enrutamiento con la IP destino, elige la mejor ruta, decrementa el TTL y reenvía el paquete por la interfaz correspondiente.',
      },
      fail: {
        title: 'TTL agotado / bloqueo de firewall',
        description: 'El TTL llega a 0 o una regla del firewall bloquea el tráfico.',
        explanation:
          'Cada router resta 1 al TTL (Time To Live). Si llega a 0 el paquete se descarta y se avisa con ICMP "Time Exceeded", lo que evita bucles infinitos. Un firewall también puede descartar el paquete si una regla lo prohíbe.',
      },
    },
  },
  {
    number: 2,
    slug: 'enlace',
    name: 'Enlace de Datos',
    color: '#8e4ec6',
    pdu: 'Trama',
    header: 'ETH',
    summary:
      'Gestiona el intercambio de tramas dentro de una red local usando direcciones físicas (MAC) y detecta errores de transmisión.',
    devices: ['Switch con mecanismo de rechazo por CRC'],
    protocols: ['Ethernet (802.3)', 'Wi-Fi (802.11)', 'ARP'],
    scenarios: {
      success: {
        title: 'Trama reenviada',
        description: 'El switch envía la trama por el puerto correspondiente.',
        explanation:
          'El switch lee la MAC destino, la busca en su tabla de direcciones y reenvía la trama solo por el puerto donde está ese equipo.',
      },
      fail: {
        title: 'Error de CRC',
        description: 'Se detecta un error de CRC y la trama es rechazada.',
        explanation:
          'Al final de cada trama viaja un código de verificación (FCS/CRC). Si el receptor calcula un CRC distinto, la trama llegó dañada y se descarta.',
      },
    },
  },
  {
    number: 1,
    slug: 'fisica',
    name: 'Física',
    color: '#7c7f87',
    pdu: 'Bits',
    header: 'BITS',
    summary:
      'Transmite los bits como señales eléctricas, ópticas o de radio a través del medio físico: cables de cobre, fibra óptica o el aire.',
    devices: ['Cable de red', 'Rack de telecomunicaciones'],
    protocols: ['Cobre (UTP)', 'Fibra óptica', 'Radiofrecuencia'],
    scenarios: {
      success: {
        title: 'Señal estable',
        description: 'La señal se transmite de forma estable por el medio.',
        explanation:
          'Los bits se codifican como pulsos que llegan al otro extremo sin distorsión suficiente para confundir un 0 con un 1.',
      },
      fail: {
        title: 'Interferencia / cable desconectado',
        description: 'Hay interferencia en el medio o el cable está desconectado.',
        explanation:
          'El ruido electromagnético deforma la señal y el receptor interpreta bits erróneos. Si el cable se desconecta no hay enlace físico y ninguna capa superior puede comunicarse.',
      },
    },
  },
];

/** Devuelve la capa por su número (1-7). */
export function getLayer(number) {
  return LAYERS.find((l) => l.number === Number(number));
}
