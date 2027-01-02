/* Familia em Foco - juncao de alteracoes entre abas do mesmo navegador (grokbot) */
    // Duas abas/janelas do app no mesmo navegador: se a outra aba salvou depois
    // da ultima leitura desta, esta junta as duas versoes antes de gravar, senao
    // gravava a copia antiga por cima e apagava o que foi feito na outra aba.
    // Juncao em 3 vias (base = ultimo estado visto por esta aba):
    // item novo em qualquer aba entra; item apagado em qualquer aba sai;
    // campo alterado nas duas: vale o desta aba.
    (function () {
      const P = window.__ffAbasPontes;
      if (!P) return;
      let baseSerial = null;
      let baseObj = null;
      let chaveVista = null;
      function chaveAtual() { return P.sessao() ? 'conta:' + P.sessao() : 'visitante'; }
      function lerSalvo() {
        try {
          if (P.sessao()) {
            const db = getAccountsDB();
            return db[P.sessao()] && db[P.sessao()].data ? db[P.sessao()].data : null;
          }
          const g = localStorage.getItem('family_app_guest_state_v5');
          return g ? JSON.parse(g) : null;
        } catch (e) { return null; }
      }
      const clone = (v) => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
      const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const ehObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
      const listaComId = (v) => Array.isArray(v) && v.every(x => ehObj(x) && x.id !== undefined && x.id !== null);
      function juntarLista(b, o, m) {
        const id = (x) => String(x.id);
        const bm = new Map(b.map(x => [id(x), x]));
        const om = new Map(o.map(x => [id(x), x]));
        const mm = new Map(m.map(x => [id(x), x]));
        const apagado = (k) => bm.has(k) && (!om.has(k) || !mm.has(k));
        const out = [];
        const vistos = new Set();
        m.forEach(x => {
          const k = id(x); vistos.add(k);
          if (apagado(k)) return;
          out.push(om.has(k) ? juntar(bm.get(k), om.get(k), x) : clone(x));
        });
        o.forEach((x, i) => {
          const k = id(x);
          if (vistos.has(k) || apagado(k)) return;
          let pos = out.length;
          for (let j = i - 1; j >= 0; j--) { const p = out.findIndex(y => id(y) === id(o[j])); if (p >= 0) { pos = p + 1; break; } }
          if (i === 0) pos = 0;
          out.splice(pos, 0, clone(x));
        });
        return out;
      }
      function juntar(b, o, m) {
        if (igual(o, b)) return clone(m);
        if (igual(m, b) || igual(m, o)) return clone(o);
        if (listaComId(m) && listaComId(o) && (b === undefined || listaComId(b))) return juntarLista(b || [], o, m);
        if (ehObj(m) && ehObj(o) && (b === undefined || ehObj(b))) {
          const out = {};
          const chaves = new Set([...Object.keys(o), ...Object.keys(m)]);
          chaves.forEach(k => {
            const bb = b ? b[k] : undefined;
            if (!(k in m)) { if (!(k in o)) return; if (b && k in b && igual(o[k], bb)) return; out[k] = clone(o[k]); return; }
            if (!(k in o)) { if (b && k in b && igual(m[k], bb)) return; out[k] = clone(m[k]); return; }
            out[k] = juntar(bb, o[k], m[k]);
          });
          return out;
        }
        return clone(m);
      }
      function marcarBase(d) { baseObj = d ? clone(d) : null; baseSerial = d ? JSON.stringify(d) : null; chaveVista = chaveAtual(); }
      const salvarOriginal = saveState;
      saveState = function () {
        try {
          if (chaveVista === chaveAtual() && baseSerial !== null) {
            const salvo = lerSalvo();
            if (salvo && typeof salvo === 'object' && JSON.stringify(salvo) !== baseSerial && !igual(salvo, P.getState())) {
              const junto = juntar(baseObj, salvo, P.getState());
              if (junto && typeof junto === 'object') { P.setState(junto); }
            }
          }
        } catch (e) { /* se a juncao falhar, salva como antes */ }
        salvarOriginal();
        try { marcarBase(lerSalvo()); } catch (e) {}
      };
      window.addEventListener('storage', function (e) {
        if (!e.key || (e.key !== 'family_app_guest_state_v5' && e.key !== 'family_app_accounts_db_v1' && e.key !== 'family_app_current_session_email')) return;
        if (chaveVista !== chaveAtual()) { try { marcarBase(lerSalvo()); } catch (err) {} return; }
        const salvo = lerSalvo();
        if (!salvo || typeof salvo !== 'object') return;
        try {
          const junto = baseObj ? juntar(baseObj, salvo, P.getState()) : salvo;
          if (junto && typeof junto === 'object') { P.setState(junto); }
          baseObj = clone(salvo); baseSerial = JSON.stringify(salvo);
          renderAll(); if (window.renderHoje) renderHoje();
        } catch (err) {}
      });
      function iniciar() { try { marcarBase(lerSalvo()); } catch (e) {} }
      if (document.readyState === 'complete') iniciar(); else window.addEventListener('load', iniciar);
    })();
