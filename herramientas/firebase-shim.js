/* Gemelo de la gestoría · Edición Firebase
 * Adaptador: da a la página el mismo window.claude.use() que tiene dentro de Claude,
 * pero guardando en Firebase (Firestore) y entrando con Firebase Authentication.
 * - db       -> Firestore. Cada documento se guarda como {j: JSON del valor}.
 * - user     -> id fijo de la tienda (todos los usuarios autorizados ven los mismos datos).
 * - downloads-> descarga normal del navegador, o la de la app Android si existe.
 * - sample   -> null (la IA de Claude no está disponible fuera de Claude).
 */
(function () {
  'use strict';
  var EDICION = '1.0';
  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var TIENDA = 'tienda';
  var cfg = window.FIREBASE_CONFIG;

  var fbPromise = null;
  function cargar() {
    if (fbPromise) return fbPromise;
    fbPromise = Promise.all([
      import(SDK + 'firebase-app.js'),
      import(SDK + 'firebase-auth.js'),
      import(SDK + 'firebase-firestore.js')
    ]).then(function (m) {
      var appM = m[0], authM = m[1], fsM = m[2];
      var app = appM.initializeApp(cfg);
      var auth = authM.getAuth(app);
      var fs;
      try {
        fs = fsM.initializeFirestore(app, { localCache: fsM.persistentLocalCache() });
      } catch (e) {
        fs = fsM.getFirestore(app);
      }
      return { authM: authM, fsM: fsM, auth: auth, fs: fs };
    });
    return fbPromise;
  }

  // ---------- pantalla de acceso ----------
  var css = '#fbGate{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;'
    + 'background:#1f5c4a;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:16px}'
    + '#fbGate form{background:#fff;color:#1b1b1b;border-radius:14px;padding:24px;width:100%;max-width:380px;box-shadow:0 10px 40px rgba(0,0,0,.25)}'
    + '#fbGate h2{margin:0 0 4px;font-size:22px;color:#1f5c4a}#fbGate p{margin:0 0 14px;font-size:14px;color:#555}'
    + '#fbGate label{display:block;font-size:14px;margin:10px 0 4px}#fbGate input{width:100%;box-sizing:border-box;font-size:16px;padding:11px;border:1px solid #bbb;border-radius:9px}'
    + '#fbGate button{width:100%;margin-top:16px;font-size:16px;padding:12px;border:0;border-radius:10px;background:#1f5c4a;color:#fff;cursor:pointer}'
    + '#fbGate button[disabled]{opacity:.6}#fbGate .err{color:#b3261e;font-size:14px;min-height:20px;margin-top:10px}'
    + '#fbGate .lnk{background:none;color:#1f5c4a;text-decoration:underline;padding:4px;margin-top:6px;font-size:14px}'
    + '#fbGate .ver{font-size:12px;color:#888;margin-top:12px;text-align:center}'
    + '#fbSal{position:fixed;right:10px;bottom:10px;z-index:9999;font-size:12px;padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#333;opacity:.85}';

  function mensajeError(e) {
    var c = (e && e.code) || '';
    if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return 'Correo o contraseña incorrectos.';
    if (/too-many-requests/.test(c)) return 'Demasiados intentos. Espera unos minutos.';
    if (/network/.test(c)) return 'Sin conexión. Revisa internet e inténtalo otra vez.';
    return 'No se ha podido entrar (' + (c || 'error') + ').';
  }

  function pedirLogin(fb) {
    return new Promise(function (resolve) {
      var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      var g = document.createElement('div'); g.id = 'fbGate';
      g.innerHTML = '<form autocomplete="on"><h2>Gemelo de la gestoría</h2>'
        + '<p>Entra con tu correo y contraseña de la tienda.</p>'
        + '<label for="fbE">Correo</label><input id="fbE" type="email" autocomplete="username" autocapitalize="none" required>'
        + '<label for="fbP">Contraseña</label><input id="fbP" type="password" autocomplete="current-password" required>'
        + '<button id="fbB">Entrar</button><button type="button" class="lnk" id="fbR">He olvidado la contraseña</button>'
        + '<div class="err" id="fbErr" role="alert"></div><div class="ver">Edición Firebase ' + EDICION + '</div></form>';
      document.body.appendChild(g);
      var f = g.querySelector('form'), er = g.querySelector('#fbErr'), b = g.querySelector('#fbB');
      f.onsubmit = function (ev) {
        ev.preventDefault(); er.textContent = ''; b.disabled = true;
        fb.authM.signInWithEmailAndPassword(fb.auth, g.querySelector('#fbE').value.trim(), g.querySelector('#fbP').value)
          .then(function (c) { g.remove(); resolve(c.user); })
          .catch(function (e) { er.textContent = mensajeError(e); b.disabled = false; });
      };
      g.querySelector('#fbR').onclick = function () {
        var em = g.querySelector('#fbE').value.trim();
        if (!em) { er.textContent = 'Escribe primero tu correo.'; return; }
        fb.authM.sendPasswordResetEmail(fb.auth, em)
          .then(function () { er.style.color = '#1f5c4a'; er.textContent = 'Te hemos enviado un correo para cambiar la contraseña.'; })
          .catch(function (e) { er.textContent = mensajeError(e); });
      };
    });
  }

  function botonSalir(fb) {
    if (document.getElementById('fbSal')) return;
    var s = document.createElement('button'); s.id = 'fbSal'; s.type = 'button';
    s.textContent = 'Salir de Firebase';
    s.onclick = function () { fb.authM.signOut(fb.auth).then(function () { location.reload(); }); };
    document.body.appendChild(s);
  }

  var userPromise = null;
  function sesion() {
    if (userPromise) return userPromise;
    userPromise = cargar().then(function (fb) {
      return new Promise(function (resolve) {
        var un = fb.authM.onAuthStateChanged(fb.auth, function (u) {
          un();
          if (u) resolve(u); else pedirLogin(fb).then(resolve);
        });
      }).then(function (u) { botonSalir(fb); return { fb: fb, user: u }; });
    });
    return userPromise;
  }

  // ---------- db ----------
  function hacerDb(fb) {
    var F = fb.fsM;
    function docRef(colPath, id) { return F.doc(fb.fs, colPath + '/' + id); }
    return {
      collection: function (path) {
        var col = F.collection(fb.fs, path);
        return {
          doc: function (id) {
            var ref = docRef(path, id);
            return {
              set: function (val) { return F.setDoc(ref, { j: JSON.stringify(val), t: F.serverTimestamp() }); },
              delete: function () { return F.deleteDoc(ref); },
              get: function () {
                return F.getDoc(ref).then(function (d) {
                  return { id: d.id, exists: d.exists(), data: function () { return d.exists() ? JSON.parse(d.data().j) : undefined; } };
                });
              }
            };
          },
          onSnapshot: function (cb, err) {
            return F.onSnapshot(col, { includeMetadataChanges: true }, function (s) {
              cb({
                metadata: { fromCache: s.metadata.fromCache },
                docs: s.docs.map(function (d) {
                  return { id: d.id, data: function () { try { return JSON.parse(d.data().j); } catch (e) { return null; } } };
                })
              });
            }, err);
          }
        };
      }
    };
  }

  // ---------- descargas ----------
  function aBase64(u8) {
    var s = '', n = 0x8000;
    for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n));
    return btoa(s);
  }
  var downloads = {
    save: function (o) {
      var data = o.data, name = o.filename || 'archivo';
      var u8;
      if (typeof data === 'string') u8 = new TextEncoder().encode(data);
      else if (data instanceof Uint8Array) u8 = data;
      else if (data instanceof ArrayBuffer) u8 = new Uint8Array(data);
      if (data instanceof Blob) {
        return data.arrayBuffer().then(function (b) { return downloads.save({ filename: name, data: new Uint8Array(b) }); });
      }
      if (window.GemeloAndroid && window.GemeloAndroid.guardar) {
        var ok = window.GemeloAndroid.guardar(name, aBase64(u8));
        return ok ? Promise.resolve() : Promise.reject({ code: 'error' });
      }
      var url = URL.createObjectURL(new Blob([u8]));
      var a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return Promise.resolve();
    }
  };

  window.GEMELO_EDICION = 'Firebase ' + EDICION;
  // Muestra la edición junto al número de versión del Gemelo
  function marcarVersion() {
    var v = document.getElementById('verBtn');
    if (!v) return false;
    if (!/Firebase/.test(v.textContent)) {
      var apk = '';
      try { if (window.GemeloAndroid) apk = ' · APK ' + window.GemeloAndroid.version(); } catch (e) {}
      v.textContent = v.textContent + ' · Firebase ' + EDICION + apk;
    }
    return true;
  }
  var tries = 0, iv = setInterval(function () { if (marcarVersion() || ++tries > 40) clearInterval(iv); }, 250);
  window.claude = Object.freeze({
    use: function (name) {
      if (!cfg) return Promise.resolve(null);
      if (name === 'downloads') return Promise.resolve(downloads);
      if (name === 'db') return sesion().then(function (s) { return hacerDb(s.fb); }).catch(function () { return null; });
      if (name === 'user') return sesion().then(function () {
        return { id: function () { return Promise.resolve(TIENDA); }, isOwner: function () { return Promise.resolve(true); } };
      }).catch(function () { return null; });
      return Promise.resolve(null);
    }
  });
})();
