/* =====================================================================
   Janela "Fazer Doação" (home) — lê /data/doacao.json (o mesmo da página Como Doar)
   Abre ao clicar em qualquer elemento com data-doacao-modal. Sem JavaScript, o link leva à página completa.
   ===================================================================== */
(function () {
    'use strict';
    var modal = document.getElementById('doacao-modal');
    if (!modal) return;
    var dialog = modal.querySelector('.doacao-dialog'), content = document.getElementById('doacao-content'), status = document.getElementById('doacao-status');
    var lastFocus = null, loaded = false;

    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function icon(c) { var i = el('i', c); i.setAttribute('aria-hidden', 'true'); return i; }
    function safePath(u) { u = String(u || '').trim(); return /^\/(?!\/)/.test(u) || /^https:\/\//.test(u) ? u : ''; }
    function say(t) { if (status) status.textContent = t; }

    function copy(text, label) {
        function ok() { say(label + ' copiado(a).'); }
        function fallback() {
            var ta = el('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); ok(); } catch (e) { say('Não foi possível copiar. Selecione o texto e copie manualmente.'); }
            document.body.removeChild(ta);
        }
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
    }
    function field(dl, label, value, copyLabel, copyText) {
        if (!value) return;
        var wrap = el('div', 'doacao-field'); wrap.appendChild(el('dt', null, label)); wrap.appendChild(el('dd', null, value));
        if (copyLabel) {
            var b = el('button', 'doacao-copy'); b.type = 'button'; b.appendChild(icon('fas fa-copy')); b.appendChild(document.createTextNode(' Copiar'));
            b.setAttribute('aria-label', 'Copiar ' + copyLabel); b.addEventListener('click', function () { copy(copyText || value, copyLabel); }); wrap.appendChild(b);
        }
        dl.appendChild(wrap);
    }
    function fallbackBox() {
        var box = el('div', 'doacao-box');
        box.appendChild(el('p', 'doacao-lead', 'Os dados para doação estão sendo atualizados. Para doar agora, fale com a nossa equipe.'));
        var row = el('div', 'doacao-actions'), a = el('a', 'btn-outline'); a.href = 'https://wa.me/5579999940193'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.appendChild(icon('fab fa-whatsapp')); a.appendChild(document.createTextNode(' Falar no WhatsApp')); row.appendChild(a); box.appendChild(row);
        content.replaceChildren(box);
    }
    function render(d) {
        var boxes = [], p = d.pix || {}, c = d.conta || {};
        if (p.chave || p.qrcode) {
            var box = el('div', 'doacao-box'), h = el('h3'); h.appendChild(icon('fas fa-qrcode')); h.appendChild(document.createTextNode(' Doe por PIX')); box.appendChild(h);
            var qr = safePath(p.qrcode);
            if (qr) { var q = el('div', 'doacao-qr'), img = el('img'); img.src = qr; img.alt = 'QR Code PIX da Fundação Fênix193'; img.width = 210; img.height = 210; q.appendChild(img); box.appendChild(q); }
            var dl = el('dl', 'doacao-fields');
            field(dl, 'Chave PIX' + (p.tipoChave ? ' (' + p.tipoChave + ')' : ''), p.chave, 'chave PIX', p.chaveCopia);
            field(dl, 'Favorecido', p.favorecido);
            if (p.copiaECola) field(dl, 'PIX copia e cola', 'Código disponível para copiar', 'código PIX copia e cola', p.copiaECola);
            box.appendChild(dl); boxes.push(box);
        }
        if (c.banco && c.conta) {
            var box2 = el('div', 'doacao-box'), h2 = el('h3'); h2.appendChild(icon('fas fa-building-columns')); h2.appendChild(document.createTextNode(' Transferência bancária')); box2.appendChild(h2);
            var dl2 = el('dl', 'doacao-fields');
            field(dl2, 'Banco', c.banco); field(dl2, 'Agência', c.agencia, 'agência'); field(dl2, 'Conta' + (c.tipoConta ? ' (' + c.tipoConta + ')' : ''), c.conta, 'número da conta'); field(dl2, 'Titular', c.titular);
            box2.appendChild(dl2); boxes.push(box2);
        }
        if (boxes.length) content.replaceChildren.apply(content, boxes); else fallbackBox();
    }
    function load() {
        if (loaded) return; loaded = true;
        fetch('/data/doacao.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(render).catch(function () { loaded = false; fallbackBox(); });
    }

    function focusables() {
        return Array.prototype.filter.call(dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'), function (n) { return !n.hidden; });
    }
    function open(trigger) {
        lastFocus = trigger || document.activeElement;
        modal.hidden = false; document.body.classList.add('doacao-open'); say(''); load();
        setTimeout(function () { dialog.focus(); }, 0);
    }
    function close() {
        modal.hidden = true; document.body.classList.remove('doacao-open');
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-doacao-modal]') : null;
        if (t && !e.defaultPrevented && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) { e.preventDefault(); open(t); }
    });
    modal.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function (e) {
        if (modal.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'Tab') {
            var f = focusables(); if (!f.length) return;
            var first = f[0], last = f[f.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });
})();
