/* =========================================================
   LEGIÓN NORTE — JAVASCRIPT DEL SITIO
   Archivo: js/script.js
   ---------------------------------------------------------
   Qué hace:
   1) Al recargar, la página arranca desde arriba.
   2) Los enlaces internos hacen desplazamiento suave.
   3) Abre y cierra el menú en celular y tablet.
   4) Actualiza el año del pie de página.
   5) Abre el visor de trabajos con navegación antes / después,
      foco atrapado y cierre accesible.
   6) Hace aparecer los elementos de cada sección al desplazarse.
   7) Abre las tarjetas de Trabajos con el scroll en pantallas anchas.

   Sin JavaScript, los enlaces de ancla y el contenido siguen
   funcionando. El visor y las animaciones son mejoras progresivas.
   ========================================================= */

(function () {
  "use strict";

  /* ---------------------------------------------------------
     1. AL RECARGAR, EMPEZAR DESDE ARRIBA
     --------------------------------------------------------- */
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  // Limpia el fragmento de la URL sin recargar la página.
  function limpiarFragmento() {
    if (!window.location.hash) {
      return;
    }

    try {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) {
      // En algunos navegadores con file:// no se puede modificar la URL.
      // No es un problema: la página sigue funcionando.
    }
  }

  limpiarFragmento();
  window.scrollTo(0, 0);

  window.addEventListener("load", function () {
    limpiarFragmento();
    window.scrollTo(0, 0);
  });


  /* ---------------------------------------------------------
     2. DESPLAZAMIENTO SUAVE EN LOS ENLACES INTERNOS
     --------------------------------------------------------- */
  var prefiereMenosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll('a[href^="#"]').forEach(function (enlace) {
    enlace.addEventListener("click", function (evento) {
      var href = enlace.getAttribute("href");

      if (!href || href === "#") {
        return;
      }

      var destino = document.querySelector(href);

      if (!destino) {
        return;
      }

      // El enlace de salto mueve el foco al contenido principal.
      if (enlace.classList.contains("salto-contenido")) {
        evento.preventDefault();
        destino.focus({ preventScroll: true });
        destino.scrollIntoView({ behavior: "auto", block: "start" });
        limpiarFragmento();
        return;
      }

      evento.preventDefault();

      if (href === "#inicio") {
        window.scrollTo({
          top: 0,
          behavior: prefiereMenosMovimiento.matches ? "auto" : "smooth"
        });
      } else {
        destino.scrollIntoView({
          behavior: prefiereMenosMovimiento.matches ? "auto" : "smooth",
          block: "start"
        });
      }

      limpiarFragmento();
    });
  });


  /* ---------------------------------------------------------
     3. MENÚ HAMBURGUESA (CELULAR Y TABLET)
     --------------------------------------------------------- */
  (function () {
    var boton = document.querySelector(".menu-boton");
    var menu = document.querySelector(".navegacion");

    if (!boton || !menu) {
      return;
    }

    function abrirMenu() {
      boton.setAttribute("aria-expanded", "true");
      boton.setAttribute("aria-label", "Cerrar menú de navegación");
      menu.classList.add("navegacion--abierta");
    }

    function cerrarMenu() {
      boton.setAttribute("aria-expanded", "false");
      boton.setAttribute("aria-label", "Abrir menú de navegación");
      menu.classList.remove("navegacion--abierta");
    }

    boton.addEventListener("click", function () {
      if (boton.getAttribute("aria-expanded") === "true") {
        cerrarMenu();
      } else {
        abrirMenu();
      }
    });

    // Al elegir una sección, se cierra el menú.
    menu.querySelectorAll("a").forEach(function (enlace) {
      enlace.addEventListener("click", cerrarMenu);
    });

    // Escape cierra el menú y devuelve el foco al botón.
    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape" && boton.getAttribute("aria-expanded") === "true") {
        cerrarMenu();
        boton.focus();
      }
    });

    // Un clic fuera del menú también lo cierra.
    document.addEventListener("click", function (evento) {
      if (boton.getAttribute("aria-expanded") !== "true") {
        return;
      }

      if (!menu.contains(evento.target) && !boton.contains(evento.target)) {
        cerrarMenu();
      }
    });

    // Si la ventana pasa a escritorio, el menú vuelve a su estado normal.
    var escritorio = window.matchMedia("(min-width: 900px)");

    function alCambiarPantalla(evento) {
      if (evento.matches) {
        cerrarMenu();
      }
    }

    if (typeof escritorio.addEventListener === "function") {
      escritorio.addEventListener("change", alCambiarPantalla);
    } else if (typeof escritorio.addListener === "function") {
      escritorio.addListener(alCambiarPantalla);
    }
  })();


  /* ---------------------------------------------------------
     4. AÑO DEL PIE DE PÁGINA
     --------------------------------------------------------- */
  var anio = document.getElementById("anio");

  if (anio) {
    var anioActual = new Date().getFullYear();
    anio.textContent = anioActual;
    anio.setAttribute("datetime", String(anioActual));
  }


  /* ---------------------------------------------------------
     5. VISOR DE TRABAJOS (MODAL ANTES / DESPUÉS)
     --------------------------------------------------------- */
  (function () {
    var visor = document.getElementById("visor-trabajos");

    if (!visor) {
      return;
    }

    var overlay = visor.querySelector(".visor__overlay");
    var panel = visor.querySelector(".visor__panel");
    var btnCerrar = visor.querySelector(".visor__cerrar");
    var btnAnterior = visor.querySelector(".visor__anterior");
    var btnSiguiente = visor.querySelector(".visor__siguiente");

    var vistaAntes = document.getElementById("visor-vista-antes");
    var vistaDespues = document.getElementById("visor-vista-despues");
    var imagenAntes = document.getElementById("visor-imagen-antes");
    var marcoVacio = document.getElementById("visor-marco-vacio");
    var tituloAntes = document.getElementById("visor-titulo-antes");
    var descripcionAntes = document.getElementById("visor-descripcion-antes");
    var detalleArreglo = document.getElementById("visor-detalle-arreglo");
    var indicador = document.getElementById("visor-indicador");

    var botonesAbrir = document.querySelectorAll(".trabajo__abrir-visor");
    var botonActivo = null;
    var vistaActual = "antes";

    // GIF transparente de 1x1: mantiene el <img> válido y sin pedidos
    // cuando el trabajo todavía no tiene una foto real.
    var imagenVacia = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

    // Elementos que quedan inactivos mientras el visor está abierto.
    var elementosDeFondo = document.querySelectorAll("header, main, footer, .whatsapp-flotante");

    function abrirVisor(boton) {
      var id = boton.getAttribute("data-trabajo-id") || "";
      var titulo = boton.getAttribute("data-trabajo-titulo") || "Trabajo";
      var antesSrc = boton.getAttribute("data-trabajo-antes") || "";
      var descripcion = boton.getAttribute("data-trabajo-descripcion") || "";
      var detalle = boton.getAttribute("data-trabajo-detalle") || descripcion;

      botonActivo = boton;

      // Vista ANTES
      tituloAntes.textContent = "Trabajo " + id + ": " + titulo;
      descripcionAntes.textContent = descripcion;

      if (antesSrc) {
        imagenAntes.src = antesSrc;
        imagenAntes.alt = "Foto antes del trabajo " + id + ": " + titulo;
        imagenAntes.hidden = false;
        marcoVacio.hidden = true;
      } else {
        imagenAntes.src = imagenVacia;
        imagenAntes.alt = "";
        imagenAntes.hidden = true;
        marcoVacio.hidden = false;
      }

      // Vista DESPUÉS
      detalleArreglo.textContent = detalle;

      vistaActual = "antes";
      mostrarVista("antes");
      actualizarBotones();
      actualizarIndicador();

      // Abre el visor
      visor.inert = false;
      visor.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-abierto");

      elementosDeFondo.forEach(function (elemento) {
        elemento.inert = true;
      });

      btnCerrar.focus();
    }

    function cerrarVisor() {
      visor.setAttribute("aria-hidden", "true");
      visor.inert = true;
      document.body.classList.remove("modal-abierto");

      elementosDeFondo.forEach(function (elemento) {
        elemento.inert = false;
      });

      // Devuelve el foco al botón que abrió el visor.
      if (botonActivo) {
        botonActivo.focus();
        botonActivo = null;
      }
    }

    function mostrarVista(vista) {
      vistaActual = vista;

      if (vista === "antes") {
        vistaAntes.hidden = false;
        vistaDespues.hidden = true;
      } else {
        vistaAntes.hidden = true;
        vistaDespues.hidden = false;
      }
    }

    function siguienteVista() {
      if (vistaActual === "antes") {
        mostrarVista("despues");
      }

      actualizarBotones();
      actualizarIndicador();
    }

    function anteriorVista() {
      if (vistaActual === "despues") {
        mostrarVista("antes");
      }

      actualizarBotones();
      actualizarIndicador();
    }

    function actualizarBotones() {
      var enAntes = vistaActual === "antes";

      btnAnterior.disabled = enAntes;
      btnSiguiente.disabled = !enAntes;
    }

    function actualizarIndicador() {
      indicador.textContent = vistaActual === "antes" ? "1 / 2" : "2 / 2";
    }

    // Lista de elementos enfocables dentro del panel.
    function obtenerFocos() {
      var selector = [
        "button:not([disabled])",
        "a[href]",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])'
      ].join(",");

      return Array.prototype.filter.call(
        panel.querySelectorAll(selector),
        function (elemento) {
          return elemento.offsetParent !== null;
        }
      );
    }

    // Cada trabajo abre el visor. Los <button> ya responden a Enter y Espacio.
    botonesAbrir.forEach(function (boton) {
      boton.addEventListener("click", function () {
        abrirVisor(boton);
      });
    });

    btnCerrar.addEventListener("click", cerrarVisor);
    btnSiguiente.addEventListener("click", siguienteVista);
    btnAnterior.addEventListener("click", anteriorVista);
    overlay.addEventListener("click", cerrarVisor);

    // Evita que un clic dentro del panel se tome como clic en el fondo.
    panel.addEventListener("click", function (evento) {
      evento.stopPropagation();
    });

    document.addEventListener("keydown", function (evento) {
      if (visor.getAttribute("aria-hidden") !== "false") {
        return;
      }

      if (evento.key === "Escape") {
        evento.preventDefault();
        cerrarVisor();
        return;
      }

      // Atrapa el foco dentro del panel mientras el visor está abierto.
      if (evento.key === "Tab") {
        var focos = obtenerFocos();

        if (!focos.length) {
          return;
        }

        var primero = focos[0];
        var ultimo = focos[focos.length - 1];

        if (evento.shiftKey && document.activeElement === primero) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primero.focus();
        }

        return;
      }

      if (evento.key === "ArrowRight") {
        evento.preventDefault();
        siguienteVista();
      }

      if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        anteriorVista();
      }
    });
  })();


  /* ---------------------------------------------------------
     6. APARICIÓN SUAVE AL DESPLAZARSE
     Los elementos de Servicios, Marcas, Quién soy y Contacto
     aparecen a medida que entran en pantalla. La clase base la
     agrega este código, así que si el script no corre todo se
     ve desde el principio.
     --------------------------------------------------------- */
  (function () {
    if (prefiereMenosMovimiento.matches || !("IntersectionObserver" in window)) {
      return;
    }

    var secciones = document.querySelectorAll("#servicios, #marcas, #quien-soy, #contacto, #trabajos");

    if (!secciones.length) {
      return;
    }

    // Elementos que se animan dentro de cada sección, en orden de aparición.
    // En #trabajos: encabezado y nota siempre; las tarjetas (.trabajo)
    // se animan con el efecto de apilamiento en escritorio, y con reveal en móvil.
    var selectorGeneral = [
      ".seccion__encabezado",
      ".tarjeta:not(.trabajo)",
      ".marca",
      ".marcas__aviso",
      ".persona__figura",
      ".persona__texto",
      ".contacto__item",
      ".contacto__acciones",
      ".trabajos__nota"
    ].join(", ");

    var observador = new IntersectionObserver(function (entradas, observadorActual) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) {
          return;
        }

        // Cada elemento se anima una sola vez.
        entrada.target.classList.add("revelar--visible");
        observadorActual.unobserve(entrada.target);
      });
    }, {
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.08
    });

    secciones.forEach(function (seccion) {
      // Elementos generales (excluye .trabajo)
      seccion.querySelectorAll(selectorGeneral).forEach(function (elemento, indice) {
        elemento.style.setProperty("--revelar-retraso", Math.min(indice, 4) * 90 + "ms");
        elemento.classList.add("revelar");
        observador.observe(elemento);
      });

      // En #trabajos, las tarjetas (.trabajo) solo revelan en móvil
      // (cuando no hay animación de apilamiento).
      if (seccion.id === "trabajos") {
        var tarjetasTrabajo = seccion.querySelectorAll(".trabajo");
        var esEscritorio = window.matchMedia("(min-width: 900px)").matches;
        var hayAnimacionApilada = seccion.classList.contains("trabajos--animado");

        if (!esEscritorio || !hayAnimacionApilada) {
          tarjetasTrabajo.forEach(function (tarjeta, indice) {
            tarjeta.style.setProperty("--revelar-retraso", Math.min(indice, 4) * 90 + "ms");
            tarjeta.classList.add("revelar");
            observador.observe(tarjeta);
          });
        }
      }
    });

    // Si cambia el modo de animación (resize), re-evaluar las tarjetas de trabajos.
    var mqEscritorio = window.matchMedia("(min-width: 900px)");
    function reevalTarjetasTrabajo() {
      var seccionTrabajos = document.getElementById("trabajos");
      if (!seccionTrabajos) return;

      var tarjetasTrabajo = seccionTrabajos.querySelectorAll(".trabajo");
      var hayAnimacionApilada = seccionTrabajos.classList.contains("trabajos--animado");

      tarjetasTrabajo.forEach(function (tarjeta) {
        var yaRevelada = tarjeta.classList.contains("revelar--visible");
        var tieneRevelar = tarjeta.classList.contains("revelar");

        if (!hayAnimacionApilada && !tieneRevelar && !yaRevelada) {
          // Móvil o sin animación: agregar reveal
          tarjeta.classList.add("revelar");
          observador.observe(tarjeta);
        } else if (hayAnimacionApilada && tieneRevelar && !yaRevelada) {
          // Se activó animación de apilamiento: quitar reveal
          tarjeta.classList.remove("revelar");
          observador.unobserve(tarjeta);
          // Asegurar que quede visible (la animación de apilamiento lo maneja)
          tarjeta.style.opacity = "";
          tarjeta.style.transform = "";
        }
      });
    }

    if (typeof mqEscritorio.addEventListener === "function") {
      mqEscritorio.addEventListener("change", reevalTarjetasTrabajo);
    } else if (typeof mqEscritorio.addListener === "function") {
      mqEscritorio.addListener(reevalTarjetasTrabajo);
    }
  })();


  /* ---------------------------------------------------------
     7. TRABAJOS: TARJETAS QUE SE ABREN CON EL SCROLL
     En pantallas anchas las tres tarjetas arrancan apiladas
     en el centro y se separan hasta su grilla normal a medida
     que se recorre la sección. El avance depende del scroll y
     vuelve atrás al subir. Solo se mueven transform y opacidad.
     --------------------------------------------------------- */
  (function () {
    var seccion = document.getElementById("trabajos");

    if (!seccion) {
      return;
    }

    var encabezado = document.querySelector(".encabezado");
    var pin = seccion.querySelector(".trabajos__pin");
    var escenario = seccion.querySelector(".trabajos__escenario");
    var contenido = escenario ? escenario.querySelector(".contenedor") : null;
    var grilla = seccion.querySelector(".trabajos__grilla");
    var tarjetas = seccion.querySelectorAll(".trabajo");

    if (!encabezado || !pin || !escenario || !contenido || !grilla || !tarjetas.length) {
      return;
    }

    var pantallaAncha = window.matchMedia("(min-width: 900px)");
    var activo = false;
    var recorrido = 0;
    var altoEncabezado = 0;
    var posicionPin = 0;
    var medidas = [];
    var textos = [];
    var turnoPintura = 0;
    var turnoMedicion = 0;

    // Cada tarjeta abre un poco después que la anterior.
    var desfase = 0.12;
    var duracion = 1 - desfase * (tarjetas.length - 1);

    // Referencias al texto de cada tarjeta.
    textos = Array.prototype.map.call(tarjetas, function (tarjeta) {
      return {
        titulo: tarjeta.querySelector(".trabajo__titulo"),
        detalle: tarjeta.querySelector(".trabajo__detalle")
      };
    });

    function limpiarTransformaciones() {
      Array.prototype.forEach.call(tarjetas, function (tarjeta, indice) {
        tarjeta.style.transform = "";
        tarjeta.style.opacity = "";
        tarjeta.style.pointerEvents = "";

        if (textos[indice].titulo) {
          textos[indice].titulo.style.opacity = "";
        }

        if (textos[indice].detalle) {
          textos[indice].detalle.style.opacity = "";
        }
      });
    }

    function medir() {
      // El encabezado fijo cambia de alto según la pantalla.
      altoEncabezado = encabezado.offsetHeight;
      document.documentElement.style.setProperty("--alto-encabezado", altoEncabezado + "px");

      // Distancia de scroll que dura la animación.
      var altoRecorrido = Math.round(window.innerHeight * 0.9);
      pin.style.setProperty("--recorrido", altoRecorrido + "px");
      recorrido = pin.offsetHeight - escenario.offsetHeight;

      // Posición absoluta del pin (no cambia con el scroll).
      posicionPin = pin.getBoundingClientRect().top + window.scrollY;

      // Vuelve a la grilla natural para medir las posiciones.
      limpiarTransformaciones();

      // Centro del escenario (viewport visible), no de la grilla.
      // Así todas las tarjetas convergen en el mismo punto.
      var cajaEscenario = escenario.getBoundingClientRect();
      var centroX = cajaEscenario.left + cajaEscenario.width / 2;
      var centroY = cajaEscenario.top + cajaEscenario.height / 2;
      var giros = [-3, 1.8, -1.8];

      medidas = Array.prototype.map.call(tarjetas, function (tarjeta, indice) {
        var caja = tarjeta.getBoundingClientRect();

        return {
          // Distancia desde la posición natural hasta el centro del escenario.
          x: centroX - (caja.left + caja.width / 2),
          y: centroY - (caja.top + caja.height / 2) + (indice - 1) * 10,
          giro: typeof giros[indice] === "number" ? giros[indice] : 0
        };
      });
    }

    function actualizar() {
      turnoPintura = 0;

      if (!activo || !recorrido) {
        return;
      }

      var progreso = (altoEncabezado + window.scrollY - posicionPin) / recorrido;

      if (progreso < 0) {
        progreso = 0;
      } else if (progreso > 1) {
        progreso = 1;
      }

      Array.prototype.forEach.call(tarjetas, function (tarjeta, indice) {
        var medida = medidas[indice];

        if (!medida) {
          return;
        }

        // Avance propio de cada tarjeta, con su pequeño retraso.
        var propio = (progreso - indice * desfase) / duracion;

        if (propio < 0) {
          propio = 0;
        } else if (propio > 1) {
          propio = 1;
        }

        // Curva suave: arranca rápido y frena al final.
        var avance = 1 - Math.pow(1 - propio, 3);
        var resto = 1 - avance;

        tarjeta.style.transform =
          "translate3d(" + (medida.x * resto).toFixed(1) + "px, " +
          (medida.y * resto).toFixed(1) + "px, 0) " +
          "rotate(" + (medida.giro * resto).toFixed(2) + "deg) " +
          "scale(" + (1 - 0.07 * resto).toFixed(3) + ")";

        tarjeta.style.opacity = (1 - 0.06 * resto).toFixed(3);

        // El texto aparece recién cuando la tarjeta está casi en su
        // lugar: así las descripciones no se pisan entre sí.
        var opacidadTexto = (avance - 0.7) / 0.2;

        if (opacidadTexto < 0) {
          opacidadTexto = 0;
        } else if (opacidadTexto > 1) {
          opacidadTexto = 1;
        }

        if (textos[indice].titulo) {
          textos[indice].titulo.style.opacity = opacidadTexto.toFixed(2);
        }

        if (textos[indice].detalle) {
          textos[indice].detalle.style.opacity = opacidadTexto.toFixed(2);
        }

        // Mientras están apiladas, las tarjetas tapadas no reciben
        // toques: así no se abre un trabajo por error.
        tarjeta.style.pointerEvents = propio < 0.85 ? "none" : "";
      });
    }

    function pedirPintura() {
      if (turnoPintura) {
        return;
      }

      turnoPintura = window.requestAnimationFrame(actualizar);
    }

    function desactivar() {
      activo = false;
      seccion.classList.remove("trabajos--animado");
      pin.style.removeProperty("--recorrido");
      limpiarTransformaciones();
    }

    function configurar() {
      turnoMedicion = 0;

      var corresponde = pantallaAncha.matches && !prefiereMenosMovimiento.matches;

      if (corresponde) {
        seccion.classList.add("trabajos--animado");

        // Si el contenido no entra en la pantalla, se prefiere la
        // grilla natural antes que recortar tarjetas.
        if (contenido.offsetHeight > escenario.clientHeight - 32) {
          corresponde = false;
        }
      }

      if (!corresponde) {
        desactivar();
        return;
      }

      activo = true;
      medir();
      actualizar();
    }

    function pedirConfiguracion() {
      if (turnoMedicion) {
        return;
      }

      turnoMedicion = window.requestAnimationFrame(configurar);
    }

    window.addEventListener("scroll", pedirPintura, { passive: true });
    window.addEventListener("resize", pedirConfiguracion);
    window.addEventListener("load", pedirConfiguracion);

    if (typeof pantallaAncha.addEventListener === "function") {
      pantallaAncha.addEventListener("change", pedirConfiguracion);
    } else if (typeof pantallaAncha.addListener === "function") {
      pantallaAncha.addListener(pedirConfiguracion);
    }

    if (typeof prefiereMenosMovimiento.addEventListener === "function") {
      prefiereMenosMovimiento.addEventListener("change", pedirConfiguracion);
    } else if (typeof prefiereMenosMovimiento.addListener === "function") {
      prefiereMenosMovimiento.addListener(pedirConfiguracion);
    }

    // Las tipografías tardan en cargar y cambian el alto de las tarjetas.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(pedirConfiguracion);
    }

    configurar();
  })();

})();
