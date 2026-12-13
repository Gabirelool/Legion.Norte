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

   Sin JavaScript, los enlaces de ancla y el contenido siguen
   funcionando. El visor es una mejora progresiva.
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

})();
