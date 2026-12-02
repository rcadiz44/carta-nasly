(function () {
  "use strict";

  var cfg = window.CARTA_CONFIG || {};
  var CLAVE_CACHE = "carta-nasly-cache";
  var contenedor = document.getElementById("carta");
  var tabs = document.getElementById("tabs");
  var buscar = document.getElementById("buscar");
  var categorias = [];

  // ---------- Utilidades ----------
  function el(tag, clase, texto) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function normalizar(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .trim();
  }

  function pesos(n) {
    return "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // Lector de CSV que respeta comillas, comas y saltos de línea dentro de celdas.
  function leerCsv(texto) {
    var filas = [], fila = [], celda = "", enComillas = false;
    texto = texto.replace(/^﻿/, "");
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (enComillas) {
        if (c === '"') {
          if (texto[i + 1] === '"') { celda += '"'; i++; }
          else enComillas = false;
        } else celda += c;
      } else if (c === '"') enComillas = true;
      else if (c === ",") { fila.push(celda); celda = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        fila.push(celda); filas.push(fila); fila = []; celda = "";
      } else celda += c;
    }
    if (celda !== "" || fila.length) { fila.push(celda); filas.push(fila); }
    return filas;
  }

  // "3400" -> [{valor:3400}]   "Mediano 7900 / Grande 8900" -> dos precios con etiqueta
  function leerPrecios(texto) {
    var partes = String(texto || "").split("/"), res = [];
    partes.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      var m = p.match(/^(.*?)\$?\s*(\d[\d.,]*)\s*$/);
      if (!m) return;
      var valor = parseInt(m[2].replace(/[.,]/g, ""), 10);
      if (isNaN(valor)) return;
      res.push({ etiqueta: m[1].replace(/[:\-–]\s*$/, "").trim(), valor: valor });
    });
    return res;
  }

  function csvACategorias(texto) {
    var filas = leerCsv(texto);
    if (filas.length < 2) throw new Error("La planilla está vacía");
    var cab = filas[0].map(normalizar);
    var col = {
      categoria: cab.indexOf("categoria"),
      nombre: cab.indexOf("nombre"),
      descripcion: cab.indexOf("descripcion"),
      precio: cab.indexOf("precio"),
      disponible: cab.indexOf("disponible")
    };
    if (col.categoria < 0 || col.nombre < 0) {
      throw new Error("Faltan las columnas 'categoria' y 'nombre'");
    }
    var lista = [], porNombre = {};
    filas.slice(1).forEach(function (f) {
      var get = function (i) { return i >= 0 && f[i] != null ? f[i].trim() : ""; };
      var nombreCat = get(col.categoria);
      if (!nombreCat) return;
      var cat = porNombre[normalizar(nombreCat)];
      if (!cat) {
        cat = { nombre: nombreCat, notas: [], items: [] };
        porNombre[normalizar(nombreCat)] = cat;
        lista.push(cat);
      }
      var nombre = get(col.nombre), desc = get(col.descripcion);
      if (!nombre) { if (desc) cat.notas.push(desc); return; }
      var disp = normalizar(get(col.disponible));
      cat.items.push({
        nombre: nombre,
        descripcion: desc,
        precios: leerPrecios(get(col.precio)),
        agotado: ["no", "n", "0", "false", "falso", "agotado"].indexOf(disp) >= 0
      });
    });
    lista = lista.filter(function (c) { return c.items.length; });
    if (!lista.length) throw new Error("La planilla no tiene productos");
    return lista;
  }

  // ---------- Dibujo ----------
  function dibujar() {
    var filtro = normalizar(buscar.value);
    contenedor.textContent = "";
    tabs.textContent = "";
    var hay = false;

    categorias.forEach(function (cat, i) {
      var items = cat.items.filter(function (it) {
        return !filtro || normalizar(it.nombre + " " + it.descripcion + " " + cat.nombre).indexOf(filtro) >= 0;
      });
      if (!items.length) return;
      hay = true;
      var id = "cat-" + i;

      var enlace = el("a", null, cat.nombre);
      enlace.href = "#" + id;
      tabs.appendChild(enlace);

      var esPromo = normalizar(cat.nombre).indexOf("promo") >= 0;
      var sec = el("section", "categoria" + (esPromo ? " promo" : ""));
      sec.id = id;
      var cabecera = el("div", "cat-cabecera");
      cabecera.appendChild(el("h2", null, cat.nombre));
      sec.appendChild(cabecera);
      cat.notas.forEach(function (n) { sec.appendChild(el("p", "nota-cat", n)); });

      var ul = el("ul", "lista");
      items.forEach(function (it) {
        var li = el("li", "item" + (it.agotado ? " agotado" : ""));
        var txt = el("div", "item-texto");
        var h3 = el("h3", null, it.nombre);
        if (it.agotado) h3.appendChild(el("span", "etiqueta-agotado", "Agotado"));
        txt.appendChild(h3);
        if (it.descripcion) txt.appendChild(el("p", null, it.descripcion));
        li.appendChild(txt);

        var pr = el("div", "precios");
        if (it.precios.length) {
          it.precios.forEach(function (p) {
            var s = el("span", "precio");
            if (p.etiqueta) s.appendChild(el("small", null, p.etiqueta));
            s.appendChild(document.createTextNode(pesos(p.valor)));
            pr.appendChild(s);
          });
        } else {
          pr.appendChild(el("span", "precio consultar", "Consultar"));
        }
        li.appendChild(pr);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      contenedor.appendChild(sec);
    });

    if (!hay) contenedor.appendChild(el("p", "estado", "No encontramos productos con esa búsqueda."));
    observarSecciones();
  }

  // Marca la pestaña de la categoría que se está viendo.
  var idActiva = null, pendiente = false;
  function marcarActiva() {
    pendiente = false;
    var secciones = contenedor.querySelectorAll(".categoria");
    if (!secciones.length) return;
    var limite = window.innerHeight * 0.4, actual = secciones[0];
    Array.prototype.forEach.call(secciones, function (s) {
      if (s.getBoundingClientRect().top <= limite) actual = s;
    });
    if (actual.id === idActiva) return;
    idActiva = actual.id;
    Array.prototype.forEach.call(tabs.children, function (a) {
      var activa = a.getAttribute("href") === "#" + idActiva;
      a.classList.toggle("activa", activa);
      if (activa) tabs.scrollTo({ left: a.offsetLeft - 12, behavior: "smooth" });
    });
  }
  function observarSecciones() {
    idActiva = null;
    marcarActiva();
  }
  window.addEventListener("scroll", marcarActiva, { passive: true });

  function mostrar(csv) {
    categorias = csvACategorias(csv);
    dibujar();
  }

  // ---------- Datos del local ----------
  function datosLocal() {
    var partes = [cfg.direccion, cfg.horario].filter(Boolean);
    document.getElementById("info").textContent = partes.join(" · ");

    var pie = document.getElementById("pie");
    if (cfg.instagram) {
      var usuario = String(cfg.instagram).replace(/^@/, "");
      var a = el("a", null, "@" + usuario);
      a.href = "https://instagram.com/" + encodeURIComponent(usuario);
      a.target = "_blank";
      a.rel = "noopener";
      pie.appendChild(document.createTextNode("Síguenos en Instagram: "));
      pie.appendChild(a);
    }

    var numero = String(cfg.whatsapp || "").replace(/\D/g, "");
    if (numero) {
      var w = document.getElementById("whatsapp");
      w.href = "https://wa.me/" + numero;
      w.hidden = false;
    }
  }

  // ---------- Carga ----------
  function cargar() {
    var respaldo = window.CARTA_RESPALDO || "";
    var guardada = null;
    try { guardada = localStorage.getItem(CLAVE_CACHE); } catch (e) {}

    // Muestra de inmediato lo último conocido; después actualiza desde la planilla.
    try { mostrar(cfg.planillaCsv && guardada ? guardada : respaldo); }
    catch (e) { try { mostrar(respaldo); } catch (e2) {} }

    if (!cfg.planillaCsv) return;
    var url = cfg.planillaCsv + (cfg.planillaCsv.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    fetch(url, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (csv) {
        mostrar(csv);
        try { localStorage.setItem(CLAVE_CACHE, csv); } catch (e) {}
      })
      .catch(function (err) {
        console.warn("No se pudo leer la planilla; se muestra la última carta guardada.", err);
      });
  }

  buscar.addEventListener("input", dibujar);
  datosLocal();
  cargar();
})();
