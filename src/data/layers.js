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
        title: 'Servicio no disponible (HTTP 503)',
        description: 'El servicio de la API se detiene y el gateway responde HTTP 503 al cliente.',
        explanation:
          'Un primer GET /api/datos recibe 200 OK. Luego el proceso de la API se detiene inesperadamente: ante el siguiente GET, el gateway detecta que el servicio está inactivo y devuelve HTTP 503 Service Unavailable (familia 5xx, error del lado del servidor). La red sigue disponible; el que está caído es el servicio web. Solución: restablecer el servicio o reintentar más tarde.',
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
        title: 'Clave de cifrado incorrecta',
        description: 'El receptor intenta descifrar con una clave distinta a la del emisor.',
        explanation:
          'El emisor cifra los datos con la clave K1, pero la clave del receptor cambió inesperadamente a K2. Los datos cifrados llegan completos, pero al descifrarlos con K2 ≠ K1 no se recupera el mensaje original: el descifrado se rechaza y los datos quedan bloqueados. Solución: restablecer la clave correcta en ambos extremos.',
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
        title: 'Sesión desincronizada',
        description: 'Un extremo pierde el estado de la sesión y rechaza continuarla.',
        explanation:
          'Las terminales A y B intercambian datos en la sesión 42 y guardan el punto de sincronización CP 02. Entonces B se reinicia y pierde el estado: cuando A intenta continuar la sesión 42 desde CP 02, B ya no la reconoce y rechaza la petición. Solución: restablecer la sesión o resincronizarla desde un punto de control común.',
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
        title: 'Segmento perdido / retransmisión',
        description: 'Un segmento TCP se pierde en el camino y el emisor lo retransmite.',
        explanation:
          'El segmento 1 (SEQ 1000) llega y el receptor confirma con ACK 1100. El segmento 2 (SEQ 1100) se pierde en tránsito: como no llega su ACK, expira el temporizador de retransmisión (RTO) y TCP reenvía los bytes pendientes desde 1100. Esta vez llega ACK 1200 y la entrega se recupera. UDP, en cambio, no retransmite: ese dato se perdería.',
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
        title: 'Red de destino inalcanzable',
        description: 'El router no tiene ruta hacia la red destino y descarta el paquete.',
        explanation:
          'El router R1 pierde la ruta hacia 192.168.30.0/24 de su tabla de enrutamiento. Cuando llega un paquete para 192.168.30.20 no hay ruta específica ni ruta predeterminada, así que lo descarta y avisa al origen con ICMP tipo 3, código 0 (Destination Network Unreachable). Los cables y puertos siguen activos: la falla es de enrutamiento, no física.',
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
        title: 'Cable desconectado',
        description: 'El conector RJ45 se sale del puerto y se pierde el enlace físico.',
        explanation:
          'Con el cable Ethernet conectado, el receptor muestra el enlace activo (LED verde). Al salirse el conector RJ45 del puerto, deja de llegar la señal: el LED pasa a rojo y el equipo marca "conexión perdida". Sin medio físico no viajan bits, así que ninguna capa superior puede comunicarse hasta reconectar el cable.',
      },
    },
  },
];

/** Devuelve la capa por su número (1-7). */
export function getLayer(number) {
  return LAYERS.find((l) => l.number === Number(number));
}
