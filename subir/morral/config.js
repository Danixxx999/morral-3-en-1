/* ============ LO ÚNICO QUE TIENES QUE CAMBIAR ============ */
window.CONFIG = {
  // Los precios del anuncio. El ahorro se calcula solo contra el precio de 1.
  packs: [
    { cantidad: 1, precio: 109900 },
    { cantidad: 2, precio: 179900 }
  ],
  // Si se agota un color, bórralo de esta lista. Solo existen estos cuatro.
  colores: ['Negro', 'Rojo', 'Azul', 'Gris'],
  // Tu base de datos. Aquí va SOLO la llave publishable. La que empieza por sb_secret nunca se pone en una página.
  supabase: { url: 'https://kdsyljrhrkhwtwdvzchw.supabase.co', llave: 'sb_publishable_py1HBNzLIkFJrGgQdDZiEg_YchdblJ3' },
  // Solo es el soporte: el pedido queda hecho con el botón, nadie tiene que escribirte.
  whatsapp: '573193418944',  // Tu número con 57 adelante y sin espacios
  pixel: ''      // ID de tu pixel de Meta
};
