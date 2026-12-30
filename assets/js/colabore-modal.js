/* =====================================================================
   Janelas do "Colabore": Fazer Doação, Ser Parceiro e Ser Voluntário.
   Abre por clique em [data-colab="doar|parceiro|voluntario"] ou pelo endereço (#doar, #parceiro, #voluntario).
   Os dados da doação vêm de /data/doacao.json.
   ===================================================================== */
(function () {
    'use strict';
    var EMAIL = 'contato@fenix193.org.br', COOLDOWN_MS = 30000, COOLDOWN_KEY = 'ff193_contact_last_sent';
    var FIREBASE_CONFIG = {
        apiKey: 'AIzaSyDJXiMyq4ncZb4neX5Rur71-l6adRZ7v3M', authDomain: 'fundacaofenix193.firebaseapp.com', projectId: 'fundacaofenix193',
        storageBucket: 'fundacaofenix193.firebasestorage.app', messagingSenderId: '263835472373', appId: '1:263835472373:web:492921e00e51a1e74750bc'
    };
    var FB = 'https://www.gstatic.com/firebasejs/9.15.0/';
    var TITLES = { doar: ['fa-hand-holding-heart', 'Faça sua doação'], parceiro: ['fa-handshake', 'Seja parceiro'], voluntario: ['fa-people-carry-box', 'Seja voluntário'] };
    var modal, dialog, title, body, lastFocus = null, panels = {};

    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function icon(c) { var i = el('i', c); i.setAttribute('aria-hidden', 'true'); return i; }

    function build() {
        modal = el('div', 'doacao-modal'); modal.id = 'colab-modal'; modal.hidden = true;
        modal.innerHTML = '<div class="doacao-backdrop" data-close></div>' +
            '<div class="doacao-dialog" role="dialog" aria-modal="true" aria-labelledby="colab-title" tabindex="-1">' +
            '<button type="button" class="doacao-close" aria-label="Fechar" data-close><i class="fas fa-xmark" aria-hidden="true"></i></button>' +
            '<h2 id="colab-title"></h2><div id="colab-body"></div></div>';
        document.body.appendChild(modal);
        dialog = modal.querySelector('.doacao-dialog'); title = modal.querySelector('#colab-title'); body = modal.querySelector('#colab-body');
        modal.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-close]')) close(); });
    }

    /* ── Doação ── */
    function donationPanel() {
        var box = el('div');
        box.appendChild(el('p', 'doacao-lead', 'Sua doação fortalece o apoio ao Corpo de Bombeiros Militar de Sergipe e às ações de Proteção e Defesa Civil.'));
        var content = el('div'), status = el('p', 'doacao-status'); status.setAttribute('role', 'status');
        content.appendChild(el('p', 'doacao-loading', 'Carregando…'));
        box.appendChild(content); box.appendChild(status);
        var actions = el('div', 'doacao-actions'), a = el('a', 'btn-outline'); a.href = '/pages/atuacao/projetos';
        a.appendChild(icon('fas fa-clipboard-list')); a.appendChild(document.createTextNode(' Ajude um projeto')); actions.appendChild(a); box.appendChild(actions);
        box.appendChild(el('p', 'doacao-safe', 'Confira sempre o favorecido: Fundação Fênix193 (CNPJ 68.745.226/0001-55).'));

        function copy(text, label) {
            function ok() { status.textContent = label + ' copiado(a).'; }
            function fallback() {
                var ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; dialog.appendChild(ta); ta.select();
                try { document.execCommand('copy'); ok(); } catch (e) { status.textContent = 'Não foi possível copiar. Selecione o texto e copie manualmente.'; }
                dialog.removeChild(ta);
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
        function empty() { content.replaceChildren(el('p', 'doacao-loading', 'Os dados para doação estão sendo atualizados. Fale conosco: ' + EMAIL + ' ou (79) 99994-0193.')); }
        fetch('/data/doacao.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
            var boxes = [], p = d.pix || {}, c = d.conta || {};
            if (p.chave || p.qrcode) {
                var card = el('div', 'doacao-box'), qr = String(p.qrcode || '');
                if (/^\/(?!\/)/.test(qr) || /^https:\/\//.test(qr)) { var q = el('div', 'doacao-qr'), img = el('img'); img.src = qr; img.alt = 'QR Code PIX da Fundação Fênix193'; img.width = 210; img.height = 210; q.appendChild(img); card.appendChild(q); }
                var dl = el('dl', 'doacao-fields');
                field(dl, 'Chave PIX' + (p.tipoChave ? ' (' + p.tipoChave + ')' : ''), p.chave, 'chave PIX', p.chaveCopia);
                field(dl, 'Favorecido', p.favorecido);
                if (p.copiaECola) field(dl, 'PIX copia e cola', 'Código disponível para copiar', 'código PIX copia e cola', p.copiaECola);
                card.appendChild(dl); boxes.push(card);
            }
            if (c.banco && c.conta) {
                var card2 = el('div', 'doacao-box'), dl2 = el('dl', 'doacao-fields');
                field(dl2, 'Banco', c.banco); field(dl2, 'Agência', c.agencia, 'agência'); field(dl2, 'Conta' + (c.tipoConta ? ' (' + c.tipoConta + ')' : ''), c.conta, 'número da conta'); field(dl2, 'Titular', c.titular);
                card2.appendChild(dl2); boxes.push(card2);
            }
            if (boxes.length) content.replaceChildren.apply(content, boxes); else empty();
        }).catch(function () { empty(); delete panels.doar; });
        return box;
    }

    /* ── Formulários ── */
    var CONSENT = '<label class="colab-check"><input type="checkbox" name="consent" required><span>Autorizo o uso dos meus dados para este contato, conforme a <a href="/pages/legal/politica-privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>';
    var CONTACT = '<label>E-mail *<input type="email" name="email" maxlength="120" autocomplete="email" required></label>' +
        '<label>WhatsApp / Telefone<input type="tel" name="telefone" maxlength="20" autocomplete="tel"></label>';
    var FIELDS = {
        parceiro: '<label>Empresa ou instituição *<input name="empresa" maxlength="100" autocomplete="organization" required></label>' +
            '<label>Seu nome *<input name="nome" maxlength="100" autocomplete="name" required></label>' + CONTACT +
            '<label>Como gostaria de colaborar? *<textarea name="mensagem" rows="3" minlength="10" maxlength="1500" required></textarea></label>' + CONSENT,
        voluntario: '<label>Nome completo *<input name="nome" maxlength="100" autocomplete="name" required></label>' + CONTACT +
            '<label>Município *<input name="cidade" maxlength="60" autocomplete="address-level2" required></label>' +
            '<label>Como quer ajudar? *<select name="area" required><option value="" disabled selected>Selecione</option><option>Eventos e ações sociais</option><option>Capacitação e cursos</option><option>Comunicação e redes sociais</option><option>Apoio administrativo</option><option>Outra forma</option></select></label>' +
            '<label class="colab-check"><input type="checkbox" name="maior" required><span>Tenho 18 anos ou mais.</span></label>' + CONSENT
    };
    function newProtocol() { var d = new Date(); return 'FF193-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
    function sendEmail(payload) {
        return fetch('https://formsubmit.co/ajax/' + EMAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!(r.ok && String(d.success) === 'true')) throw new Error(d.message || r.status); }); });
    }
    function saveCopy(doc) {
        return Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-firestore.js')]).then(function (m) {
            var app = m[0], fs = m[1], inst = app.getApps().length ? app.getApps()[0] : app.initializeApp(FIREBASE_CONFIG);
            return fs.addDoc(fs.collection(fs.getFirestore(inst), 'contacts'), Object.assign({}, doc, { read: false, createdAt: fs.serverTimestamp() }));
        });
    }
    function limit(p) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, 15000); })]); }
    function payloads(type, v, protocolo) {
        var parceiro = type === 'parceiro', assunto = parceiro ? 'Parceria' : 'Voluntariado';
        var email = { 'Protocolo': protocolo, 'Assunto': assunto, 'Nome': v.nome };
        if (parceiro) email['Empresa'] = v.empresa; else { email['Município'] = v.cidade; email['Como quer ajudar'] = v.area; email['Maior de 18 anos'] = 'Sim'; }
        email['E-mail'] = v.email; email['WhatsApp / Telefone'] = v.telefone || '—'; if (parceiro) email['Mensagem'] = v.mensagem;
        email._subject = '[Site] ' + assunto + ' — ' + (parceiro ? v.empresa : v.nome) + ' — ' + protocolo; email._template = 'table'; email._captcha = 'false'; email._honey = ''; email.name = v.nome; email.email = v.email;
        var doc = { nome: parceiro ? v.nome + ' (' + v.empresa + ')' : v.nome, email: v.email, telefone: v.telefone || '', cidade: v.cidade || '', assunto: parceiro ? 'parceria' : 'voluntariado',
            mensagem: parceiro ? 'Empresa: ' + v.empresa + '\n\n' + v.mensagem : 'Voluntariado\nComo quer ajudar: ' + v.area + '\nMaior de 18 anos: Sim', protocolo: protocolo, anonimo: false };
        return { email: email, doc: doc };
    }
    function formPanel(type) {
        var box = el('div');
        box.appendChild(el('p', 'doacao-lead', type === 'parceiro' ? 'Preencha os dados e nossa equipe entra em contato.' : 'Conte um pouco sobre você e nossa equipe entra em contato.'));
        var form = el('form', 'colab-form'); form.noValidate = true;
        form.innerHTML = '<input class="colab-honey" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' + FIELDS[type] +
            '<p class="colab-msg" role="alert" hidden></p><button type="submit" class="btn-primary">Enviar</button>';
        box.appendChild(form);
        var msg = form.querySelector('.colab-msg'), btn = form.querySelector('button[type="submit"]');
        function say(t) { msg.textContent = t; msg.hidden = false; }
        form.addEventListener('submit', function (e) {
            e.preventDefault(); msg.hidden = true;
            var v = {}; Array.prototype.forEach.call(form.elements, function (f) { if (f.name) v[f.name] = String(f.value).trim(); });
            if (v.website) return;
            if (!form.reportValidity()) return;
            var last = 0; try { last = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0); } catch (x) { }
            var wait = COOLDOWN_MS - (Date.now() - last);
            if (wait > 0) { say('Aguarde ' + Math.ceil(wait / 1000) + 's antes de enviar outra mensagem.'); return; }
            var protocolo = newProtocol(), p = payloads(type, v, protocolo);
            btn.disabled = true; btn.textContent = 'Enviando…';
            Promise.allSettled([limit(sendEmail(p.email)), limit(saveCopy(p.doc))]).then(function (res) {
                btn.disabled = false; btn.textContent = 'Enviar';
                if (res[0].status !== 'fulfilled' && res[1].status !== 'fulfilled') { say('Não foi possível enviar agora. Tente de novo ou escreva para ' + EMAIL + '.'); return; }
                try { sessionStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (x) { }
                var ok = el('p', 'colab-ok', 'Recebemos os seus dados. Protocolo ' + protocolo + '. Nossa equipe entrará em contato.'); ok.setAttribute('role', 'status'); ok.tabIndex = -1;
                box.replaceChildren(ok); ok.focus(); delete panels[type];
            });
        });
        return box;
    }

    /* ── Abrir e fechar ── */
    function open(type, trigger) {
        if (!TITLES[type]) return;
        if (!modal) build();
        lastFocus = trigger || document.activeElement;
        title.replaceChildren(icon('fas ' + TITLES[type][0]), document.createTextNode(' ' + TITLES[type][1]));
        if (!panels[type]) panels[type] = type === 'doar' ? donationPanel() : formPanel(type);
        body.replaceChildren(panels[type]);
        modal.hidden = false; document.body.classList.add('doacao-open');
        setTimeout(function () { dialog.focus(); }, 0);
    }
    function close() {
        modal.hidden = true; document.body.classList.remove('doacao-open');
        if (TITLES[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search);
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-colab]') : null;
        if (t && !e.defaultPrevented && !(e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) { e.preventDefault(); open(t.getAttribute('data-colab'), t); }
    });
    document.addEventListener('keydown', function (e) {
        if (!modal || modal.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key !== 'Tab') return;
        var f = Array.prototype.filter.call(dialog.querySelectorAll('a[href], button:not([disabled]), input:not([tabindex="-1"]), select, textarea'), function (n) { return n.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], end = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { e.preventDefault(); end.focus(); }
        else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
    });
    function fromHash() { var h = location.hash.slice(1); if (TITLES[h]) open(h); }
    window.addEventListener('hashchange', fromHash);
    fromHash();
})();
