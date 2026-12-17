/* =============================================================
   CHATBOT FLUTUANTE — LuminIA · Guia de Ajuda Fundação Fênix193
   ============================================================= */

class Chatbot {
    constructor() {
        this.toggle = document.getElementById('chatbotToggle');
        this.box = document.getElementById('chatbotBox');
        this.close = document.getElementById('chatbotClose');
        this.body = document.getElementById('chatbotBody');
        this.options = document.getElementById('chatbotOptions');
        this.badge = document.querySelector('.chatbot-badge');
        this.teaser = document.getElementById('chatbotTeaser');
        this.teaserDismiss = document.getElementById('chatbotTeaserDismiss');

        // Detecta se estamos numa subpágina (pages/) para ajustar o caminho do avatar
        this.avatarPath = '/assets/img/logos/luminia.webp';

        if (!this.toggle || !this.box || !this.close || !this.body || !this.options) {
            console.error('[LuminIA] Elementos do chatbot não encontrados.');
            return;
        }

        this.init();
    }

    // ── Caminho relativo para links internos ──────────────────
    _href(path) {
        // Caminho absoluto a partir da raiz do site: funciona em qualquer profundidade
        // de URL (inclusive na página 404, que é servida no endereço que foi digitado).
        return `/${path}`;
    }

    // ── Inicialização ─────────────────────────────────────────
    init() {
        this.toggle.addEventListener('click', () => this.toggleChat());
        this.close.addEventListener('click', () => this.closeChat());
        this.buildPhoneFrame();   // visual de smartphone (moldura, barra de status, campo de resposta)
        this.showInitialOptions();
        this.initTeaser();
    }

    toggleChat() {
        const isActive = this.box.classList.toggle('active');
        document.body.classList.toggle('chatbot-open', isActive);
        this.toggle.classList.toggle('active');
        this.hideTeaser();
        if (isActive) {
            if (this.badge) this.badge.style.display = 'none';
            setTimeout(() => this.scrollToBottom(), 300);
        }
    }

    closeChat() {
        document.body.classList.remove('chatbot-open');
        this.setPanel(false);
        this.box.classList.remove('active');
        this.toggle.classList.remove('active');
    }

    // ── Visual de smartphone ───────────────────────────────────
    // Reorganiza o markup que já existe em cada página (sem mudar IDs nem a lógica):
    // moldura + barra de status + cabeçalho + conversa + campo de resposta + barra inferior.
    buildPhoneFrame() {
        const container = this.box.closest('.chatbot-container');
        const header = this.box.querySelector('.chatbot-header');
        const footer = document.getElementById('chatbotFooter');
        if (!container || !header || !footer || this.box.querySelector('.phone-screen')) return;

        const screen = document.createElement('div');
        screen.className = 'phone-screen';

        const status = document.createElement('div');
        status.className = 'phone-statusbar';
        status.setAttribute('aria-hidden', 'true');
        const clock = document.createElement('span');
        clock.id = 'phoneClock';
        const notch = document.createElement('span');
        notch.className = 'phone-notch';
        const icons = document.createElement('span');
        icons.className = 'phone-status-icons';
        ['fa-signal', 'fa-wifi', 'fa-battery-full'].forEach(c => {
            const i = document.createElement('i');
            i.className = 'fas ' + c;
            icons.appendChild(i);
        });
        status.append(clock, notch, icons);

        const minimize = document.createElement('button');
        minimize.type = 'button';
        minimize.className = 'chatbot-minimize';
        minimize.id = 'chatbotMinimize';
        minimize.setAttribute('aria-label', 'Minimizar chat');
        const back = document.createElement('i');
        back.className = 'fas fa-chevron-left';
        minimize.appendChild(back);
        minimize.addEventListener('click', () => this.closeChat());
        header.insertBefore(minimize, header.firstChild);

        const composer = document.createElement('button');
        composer.type = 'button';
        composer.className = 'chatbot-composer';
        composer.id = 'chatbotComposer';
        composer.disabled = true;
        composer.setAttribute('aria-expanded', 'false');
        composer.setAttribute('aria-controls', 'chatbotOptions');
        const label = document.createElement('span');
        label.id = 'chatbotComposerLabel';
        label.textContent = 'Escolha uma opção…';
        const arrow = document.createElement('i');
        arrow.className = 'fas fa-chevron-up';
        arrow.setAttribute('aria-hidden', 'true');
        composer.append(label, arrow);
        composer.addEventListener('click', () => this.setPanel(!footer.classList.contains('open')));

        const homebar = document.createElement('div');
        homebar.className = 'phone-homebar';
        homebar.setAttribute('aria-hidden', 'true');
        footer.append(composer, homebar);

        screen.append(status, header, this.body, footer);
        this.box.appendChild(screen);
        this.box.setAttribute('role', 'dialog');
        this.box.setAttribute('aria-label', 'Conversa com a LuminIA');

        this.footer = footer;
        this.composer = composer;
        this.composerLabel = label;
        container.classList.add('phone-ui');
        this.stampInitial();
    }

    hhmm() {
        return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }

    timeStamp() {
        const t = document.createElement('span');
        t.className = 'message-time';
        t.textContent = this.hhmm();
        return t;
    }

    // Relógio da barra de status + hora na mensagem de boas-vindas (que já vem no HTML)
    stampInitial() {
        const tick = () => {
            const h = this.hhmm();
            const clock = document.getElementById('phoneClock');
            if (clock) clock.textContent = h;
            this.body.querySelectorAll('.message-content').forEach(c => {
                if (!c.querySelector('.message-time')) c.appendChild(this.timeStamp());
            });
        };
        tick();
        setInterval(tick, 30000);
    }

    // Painel de opções (abre para cima, sobre a conversa)
    setPanel(open) {
        if (!this.footer || !this.composer) return;
        const can = open && !this.composer.disabled;
        this.footer.classList.toggle('open', can);
        this.composer.setAttribute('aria-expanded', String(can));
    }

    setComposer(ready) {
        if (!this.composer) return;
        this.composer.disabled = !ready;
        if (this.composerLabel) {
            this.composerLabel.textContent = ready ? 'Toque para escolher…' : 'LuminIA está digitando…';
        }
        this.footer.classList.toggle('has-options', ready);
        if (!ready) this.setPanel(false);
    }

    // ── Balão de convite proativo ──────────────────────────────
    // Aparece uma vez por sessão, alguns segundos depois de a pessoa
    // chegar ao site, convidando-a a pedir ajuda — sem abrir o chat sozinho.
    initTeaser() {
        if (!this.teaser) return;
        if (sessionStorage.getItem('luminiaTeaserShown')) return;

        const showTimer = setTimeout(() => {
            if (this.box.classList.contains('active')) return;
            this.teaser.classList.add('show');
            sessionStorage.setItem('luminiaTeaserShown', '1');
            setTimeout(() => this.hideTeaser(), 10000);
        }, 4000);

        this.teaser.addEventListener('click', () => {
            clearTimeout(showTimer);
            this.hideTeaser();
            if (!this.box.classList.contains('active')) this.toggleChat();
        });

        if (this.teaserDismiss) {
            this.teaserDismiss.addEventListener('click', (e) => {
                e.stopPropagation();
                clearTimeout(showTimer);
                this.hideTeaser();
            });
        }
    }

    hideTeaser() {
        if (this.teaser) this.teaser.classList.remove('show');
    }

    scrollToBottom() {
        this.body.scrollTop = this.body.scrollHeight;
    }

    // ── Adiciona mensagem (bot ou usuário) ────────────────────
    addMessage(text, isUser = false, delay = 0) {
        setTimeout(() => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `chatbot-message ${isUser ? 'user-message' : 'bot-message'}`;

            const avatar = document.createElement('div');
            avatar.className = 'message-avatar';
            avatar.innerHTML = isUser
                ? '<i class="fas fa-user"></i>'
                : `<img src="${this.avatarPath}" alt="LuminIA">`;

            const content = document.createElement('div');
            content.className = 'message-content';

            if (Array.isArray(text)) {
                text.forEach(paragraph => {
                    const p = document.createElement('p');
                    p.innerHTML = paragraph;
                    content.appendChild(p);
                });
            } else {
                const p = document.createElement('p');
                p.innerHTML = text;
                content.appendChild(p);
            }

            content.appendChild(this.timeStamp());
            messageDiv.appendChild(avatar);
            messageDiv.appendChild(content);
            this.body.appendChild(messageDiv);
            this.scrollToBottom();
        }, delay);
    }

    // ── Adiciona mensagem com link clicável ───────────────────
    addLinkMessage(label, icon, href, external = false) {
        const div = document.createElement('div');
        div.className = 'chatbot-message bot-message';
        div.innerHTML = `
<div class="message-avatar"><img src="${this.avatarPath}" alt="LuminIA"></div>
<div class="message-content">
    <p><a href="${href}" ${external ? 'target="_blank" rel="noopener"' : ''} class="chatbot-link">
        <i class="${icon}"></i> ${label}
    </a></p>
    <span class="message-time">${this.hhmm()}</span>
</div>`;
        this.body.appendChild(div);
        this.scrollToBottom();
    }

    // ── Indicador de digitação ────────────────────────────────
    showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'chatbot-message bot-message typing-message';
        typingDiv.innerHTML = `
<div class="message-avatar"><img src="${this.avatarPath}" alt="LuminIA"></div>
<div class="message-content">
    <div class="typing-indicator">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
    </div>
</div>`;
        this.body.appendChild(typingDiv);
        this.scrollToBottom();
        return typingDiv;
    }

    removeTypingIndicator(indicator) {
        if (indicator && indicator.parentNode) indicator.parentNode.removeChild(indicator);
    }

    clearOptions() { this.options.innerHTML = ''; this.setComposer(false); }

    // ── Exibe botões de opção ─────────────────────────────────
    showOptions(optionsArray) {
        const keepOpen = !!(this.footer && this.footer.classList.contains('open'));   // "Mais opções" mantém o painel aberto
        this.clearOptions();
        optionsArray.forEach(option => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerHTML = `
                <span class="option-btn-icon"><i class="${option.icon}"></i></span>
                <span class="option-btn-label">${option.text}</span>
                <i class="fas fa-chevron-right option-btn-arrow" aria-hidden="true"></i>
            `;
            btn.onclick = typeof option.action === 'function'
                ? option.action
                : () => this.handleOption(option);
            this.options.appendChild(btn);
        });
        this.setComposer(true);
        if (keepOpen) this.setPanel(true);
    }

    // ── Menu com NO MÁXIMO 4 botões ───────────────────────────
    // items: opções de conteúdo. back: botão "Voltar" opcional (sempre o último).
    // Se tudo couber em 4 botões, mostra direto. Se não, divide em páginas:
    //   1ª página ........ 3 opções + "Mais opções"
    //   páginas do meio .. 2 opções + "Anteriores" + "Mais opções"
    //   última página .... opções restantes + "Anteriores" (+ "Voltar", se houver)
    // Nenhuma opção some: todas continuam acessíveis, só que em mais de uma tela.
    showMenu(items, back = null, page = 0) {
        const MAX = 4;
        if (items.length + (back ? 1 : 0) <= MAX) {
            this.showOptions(back ? [...items, back] : items);
            return;
        }
        const pages = [];
        const rest = items.slice();
        while (rest.length) {
            if (!pages.length) { pages.push(rest.splice(0, 3)); continue; }
            const lastCapacity = MAX - 1 - (back ? 1 : 0);
            pages.push(rest.length <= lastCapacity ? rest.splice(0) : rest.splice(0, 2));
        }
        const i = Math.min(Math.max(page, 0), pages.length - 1);
        const buttons = [...pages[i]];
        if (i > 0) {
            buttons.push({ text: 'Anteriores', icon: 'fas fa-angles-left', action: () => this.showMenu(items, back, i - 1) });
        }
        if (i < pages.length - 1) {
            buttons.push({ text: 'Mais opções', icon: 'fas fa-ellipsis', action: () => this.showMenu(items, back, i + 1) });
        } else if (back) {
            buttons.push(back);
        }
        this.showOptions(buttons);
    }

    // ── Processa clique numa opção ────────────────────────────
    handleOption(option) {
        this.addMessage(option.text, true);
        this.clearOptions();
        const typing = this.showTypingIndicator();
        setTimeout(() => {
            this.removeTypingIndicator(typing);
            this.processAction(option.action);
        }, 900 + Math.random() * 400);
    }

    // ── Roteador de ações ─────────────────────────────────────
    processAction(action) {
        const map = {
            // Categorias principais
            'sobre': () => this.handleSobre(),
            'atuacao': () => this.handleAtuacao(),
            'como_ajudar': () => this.handleComoAjudar(),
            'transparencia': () => this.handleTransparencia(),
            'contato': () => this.handleContato(),
            'navegacao': () => this.handleNavegacao(),
            'nav_institucional': () => this.handleNavInstitucional(),
            'nav_atuacao': () => this.handleNavAtuacao(),
            'nav_outros': () => this.handleNavOutros(),
            // Subcategorias — Sobre
            'quem_somos': () => this.handleQuemSomos(),
            'historia': () => this.handleHistoria(),
            'missao': () => this.handleMissao(),
            'equipe': () => this.handleEquipe(),
            // Subcategorias — Atuação
            'projetos': () => this.handleProjetos(),
            'capacitacao': () => this.handleCapacitacao(),
            'eventos': () => this.handleEventos(),
            'parcerias': () => this.handleParcerias(),
            // Subcategorias — Como ajudar
            'doacao': () => this.handleDoacao(),
            'voluntariado': () => this.handleVoluntariado(),
            'parceria_empresa': () => this.handleParceriaEmpresa(),
            // Subcategorias — Contato
            'contato_whatsapp': () => this.handleContatoWhatsApp(),
            'contato_form': () => this.handleContatoForm(),
            'contato_redes': () => this.handleContatoRedes(),
            // Navegação
            // Utilitários
            'back': () => this.backToMenu(),
        };
        (map[action] || (() => this.backToMenu()))();
    }

    // ══════════════════════════════════════════════════════════
    //  MENU INICIAL
    // ══════════════════════════════════════════════════════════
    showInitialOptions() {
        this.showMenu([
            { text: 'Sobre a Fundação', icon: 'fas fa-landmark', action: 'sobre' },
            { text: 'Projetos e atuação', icon: 'fas fa-clipboard-list', action: 'atuacao' },
            { text: 'Como colaborar', icon: 'fas fa-hand-holding-heart', action: 'como_ajudar' },
            { text: 'Transparência', icon: 'fas fa-file-shield', action: 'transparencia' },
            { text: 'Ir direto para uma página', icon: 'fas fa-compass', action: 'navegacao' },
            { text: 'Falar com a Fundação', icon: 'fas fa-comments', action: 'contato' },
        ]);
    }

    // ══════════════════════════════════════════════════════════
    //  SOBRE A FUNDAÇÃO
    // ══════════════════════════════════════════════════════════
    handleSobre() {
        this.addMessage([
            '<strong>Sobre a Fundação Fênix193 🔥</strong>',
            'Somos uma organização sem fins lucrativos que apoia o <strong>Corpo de Bombeiros Militar de Sergipe (CBMSE)</strong> e as ações de <strong>Proteção e Defesa Civil</strong>.',
            'O que você quer saber?'
        ]);
        setTimeout(() => {
            this.showOptions([
                { text: 'Quem somos', icon: 'fas fa-users', action: 'quem_somos' },
                { text: 'Missão e valores', icon: 'fas fa-bullseye', action: 'missao' },
                { text: 'Nossa equipe', icon: 'fas fa-id-badge', action: 'equipe' },
                { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' },
            ]);
        }, 900);
    }

    handleQuemSomos() {
        this.addMessage([
            '<strong>Quem Somos 🏛️</strong>',
            'A Fundação Fênix193 é uma entidade privada sem fins lucrativos, com sede em Aracaju/SE, criada para fortalecer as atividades do CBMSE e da Defesa Civil.',
            'Atuamos captando recursos, promovendo capacitações, realizando eventos e firmando parcerias estratégicas em prol da segurança pública sergipana.',
        ]);
        setTimeout(() => this.addLinkMessage('Abrir a página Quem Somos', 'fas fa-arrow-right', this._href('pages/institucional/quem-somos')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleHistoria() {
        this.addMessage([
            '<strong>Nossa História 📖</strong>',
            'A Fundação Fênix193 nasceu da necessidade de criar um elo sólido entre a sociedade civil e o Corpo de Bombeiros Militar de Sergipe.',
            'Ao longo dos anos, construímos uma trajetória de compromisso com a segurança, a solidariedade e o desenvolvimento institucional.',
        ]);
        setTimeout(() => this.addLinkMessage('Ler nossa história completa', 'fas fa-book-open', this._href('pages/institucional/nossa-historia')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleMissao() {
        this.addMessage([
            '<strong>Missão, Visão e Valores 🎯</strong>',
            '<strong>Missão:</strong> Apoiar o CBMSE e a Defesa Civil, fortalecendo a proteção da sociedade sergipana.',
            '<strong>Visão:</strong> Ser referência no apoio às instituições de segurança pública em Sergipe.',
            '<strong>Valores:</strong> Transparência, Solidariedade, Comprometimento, Inovação e Respeito à vida.',
        ]);
        setTimeout(() => this.addLinkMessage('Ver missão e valores completos', 'fas fa-bullseye', this._href('pages/institucional/missao-valores')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleEquipe() {
        this.addMessage([
            '<strong>Nossa Equipe 👥</strong>',
            'A Fundação é gerida por um time dedicado de diretores, colaboradores e voluntários comprometidos com a missão institucional.',
            'Conheça os membros que fazem a Fênix193 acontecer:',
        ]);
        setTimeout(() => this.addLinkMessage('Conhecer a equipe', 'fas fa-users', this._href('pages/institucional/equipe')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    // ══════════════════════════════════════════════════════════
    //  ATUAÇÃO
    // ══════════════════════════════════════════════════════════
    handleAtuacao() {
        this.addMessage([
            '<strong>Projetos e Atuação 🚒</strong>',
            'A Fênix193 atua em projetos, capacitações, eventos e parcerias para fortalecer o CBMSE e a Defesa Civil.',
        ]);
        setTimeout(() => {
            this.showMenu([
                { text: 'Projetos', icon: 'fas fa-clipboard-list', action: 'projetos' },
                { text: 'Capacitação', icon: 'fas fa-graduation-cap', action: 'capacitacao' },
                { text: 'Eventos', icon: 'fas fa-calendar-days', action: 'eventos' },
                { text: 'Parcerias', icon: 'fas fa-handshake', action: 'parcerias' },
            ], { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' });
        }, 800);
    }

    handleProjetos() {
        this.addMessage([
            '<strong>Projetos 📋</strong>',
            'A Fundação desenvolve projetos voltados ao aparelhamento do CBMSE, à prevenção de acidentes e à promoção da cultura de segurança em Sergipe.',
            'Cada projeto é pensado para gerar impacto real na proteção da população sergipana.',
        ]);
        setTimeout(() => this.addLinkMessage('Ver todos os projetos', 'fas fa-clipboard-list', this._href('pages/atuacao/projetos')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleCapacitacao() {
        this.addMessage([
            '<strong>Capacitação e Treinamentos 🎓</strong>',
            'Promovemos cursos, oficinas e treinamentos voltados tanto para bombeiros militares quanto para a população civil.',
            'As ações de capacitação incluem primeiros socorros, combate a incêndio, salvamento e proteção em situações de risco.',
        ]);
        setTimeout(() => this.addLinkMessage('Ver programas de capacitação', 'fas fa-graduation-cap', this._href('pages/atuacao/capacitacao')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleEventos() {
        this.addMessage([
            '<strong>Eventos 📅</strong>',
            'A Fundação Fênix193 organiza e apoia eventos de sensibilização, arrecadação e integração com a sociedade sergipana.',
            'Fique por dentro dos próximos eventos e participe!',
        ]);
        setTimeout(() => this.addLinkMessage('Ver agenda de eventos', 'fas fa-calendar-days', this._href('pages/atuacao/eventos')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    handleParcerias() {
        this.addMessage([
            '<strong>Parcerias Institucionais 🤝</strong>',
            'Contamos com parceiros estratégicos — empresas, entidades e órgãos públicos — que acreditam na missão da Fundação.',
            'Juntos, ampliamos nosso impacto e alcançamos mais pessoas em Sergipe.',
        ]);
        setTimeout(() => this.addLinkMessage('Conhecer nossos parceiros', 'fas fa-handshake', this._href('pages/atuacao/parcerias')), 500);
        setTimeout(() => this.showBackToMenuOptions(), 1500);
    }

    // ══════════════════════════════════════════════════════════
    //  COMO AJUDAR
    // ══════════════════════════════════════════════════════════
    handleComoAjudar() {
        this.addMessage([
            '<strong>Como Colaborar 💛</strong>',
            'Você pode apoiar a Fênix193 de diferentes formas:',
        ]);
        setTimeout(() => {
            this.showOptions([
                { text: 'Fazer uma doação', icon: 'fas fa-donate', action: 'doacao' },
                { text: 'Voluntariado', icon: 'fas fa-hands-helping', action: 'voluntariado' },
                { text: 'Parceria empresarial', icon: 'fas fa-building', action: 'parceria_empresa' },
                { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' },
            ]);
        }, 800);
    }

    handleDoacao() {
        this.addMessage([
            '<strong>Faça uma Doação ❤️‍🔥</strong>',
            'Sua doação financia projetos e equipamentos que protegem vidas em Sergipe, com total transparência.',
            'Veja como doar por PIX ou transferência:',
        ]);
        this.addLinkMessage('Abrir a página Como Doar', 'fas fa-hand-holding-heart', this._href('pages/colabore/doar'));
        setTimeout(() => this._contatoRapido(), 800);
    }

    handleVoluntariado() {
        this.addMessage([
            '<strong>Voluntariado 🙌</strong>',
            'Você pode colaborar em eventos, ações comunitárias, comunicação e captação de recursos.',
        ]);
        this.addLinkMessage('Fazer meu cadastro de voluntário', 'fas fa-people-carry-box', this._href('pages/colabore/seja-voluntario'));
        setTimeout(() => this._contatoRapido(), 800);
    }

    handleParceriaEmpresa() {
        this.addMessage([
            '<strong>Parceria Empresarial 🏢</strong>',
            'Empresas parceiras reforçam seu ESG e contribuem diretamente com a segurança pública sergipana.',
        ]);
        this.addLinkMessage('Enviar proposta de parceria', 'fas fa-handshake', this._href('pages/colabore/seja-parceiro'));
        setTimeout(() => this._contatoRapido(), 800);
    }

    // ── Atalho: opções de contato rápido ─────────────────────
    _contatoRapido() {
        this.showOptions([
            { text: 'WhatsApp', icon: 'fab fa-whatsapp', action: 'contato_whatsapp' },
            { text: 'Formulário', icon: 'fas fa-envelope', action: 'contato_form' },
            { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' },
        ]);
    }

    // ══════════════════════════════════════════════════════════
    //  TRANSPARÊNCIA
    // ══════════════════════════════════════════════════════════
    handleTransparencia() {
        this.addMessage([
            '<strong>Transparência 📂</strong>',
            'Acesse relatórios, demonstrativos financeiros, atas e documentos institucionais:',
        ]);
        setTimeout(() => this.addLinkMessage('Página de Transparência', 'fas fa-file-shield', this._href('pages/transparencia')), 400);
        setTimeout(() => {
            this.addMessage('Não encontrou o documento? Fale conosco.');
            this._contatoRapido();
        }, 1200);
    }

    // ══════════════════════════════════════════════════════════
    //  CONTATO
    // ══════════════════════════════════════════════════════════
    handleContato() {
        this.addMessage('Como prefere entrar em contato? 📬');
        setTimeout(() => {
            this.showOptions([
                { text: 'WhatsApp', icon: 'fab fa-whatsapp', action: 'contato_whatsapp' },
                { text: 'Formulário', icon: 'fas fa-envelope', action: 'contato_form' },
                { text: 'Redes sociais', icon: 'fas fa-share-nodes', action: 'contato_redes' },
                { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' },
            ]);
        }, 700);
    }

    handleContatoWhatsApp() {
        this.addMessage('Ótimo! Vou abrir o WhatsApp da Fundação para você. 📲');
        setTimeout(() => {
            this.addLinkMessage('Abrir WhatsApp da Fundação', 'fab fa-whatsapp', 'https://wa.me/5579999940193', true);
        }, 400);
        setTimeout(() => {
            this.addMessage('Nosso time responde em horário comercial. 🕘');
            this.showBackToMenuOptions();
        }, 1200);
    }

    handleContatoForm() {
        this.addMessage('Você pode enviar uma mensagem diretamente pelo formulário na seção de Contato da página inicial.');
        setTimeout(() => this.addLinkMessage('Ir para o Formulário de Contato', 'fas fa-paper-plane', this._href('pages/contato/fale-conosco')), 400);
        setTimeout(() => this.showBackToMenuOptions(), 1200);
    }

    handleContatoRedes() {
        this.addMessage([
            '<strong>Redes Sociais 📣</strong>',
            'Siga a Fundação Fênix193 nas redes sociais e fique por dentro de tudo que acontece:',
        ]);
        setTimeout(() => {
            this.addLinkMessage('Instagram', 'fab fa-instagram', 'https://instagram.com/fundacaofenix193', true);
        }, 400);
        setTimeout(() => {
            this.addLinkMessage('Facebook', 'fab fa-facebook', 'https://facebook.com/fundacaofenix193', true);
        }, 700);
        setTimeout(() => {
            this.addMessage(['Gostou do nosso trabalho? Sua avaliação no Google ajuda mais pessoas a conhecerem a Fundação:']);
            this.addLinkMessage('Avaliar no Google', 'fas fa-star', 'https://g.page/r/CSs-dW7-kpUVEBM/review', true);
        }, 1000);
        setTimeout(() => this.showBackToMenuOptions(), 2000);
    }

    // ══════════════════════════════════════════════════════════
    //  NAVEGAÇÃO RÁPIDA
    // ══════════════════════════════════════════════════════════
    handleNavegacao() {
        this.addMessage([
            '<strong>Navegação Rápida 🧭</strong>',
            'Posso te levar direto para qualquer página do site. Qual grupo você procura?',
        ]);
        setTimeout(() => {
            this.showMenu([
                { text: 'Institucional', icon: 'fas fa-landmark', action: 'nav_institucional' },
                { text: 'Projetos e atuação', icon: 'fas fa-clipboard-list', action: 'nav_atuacao' },
                { text: 'Transparência e contato', icon: 'fas fa-file-shield', action: 'nav_outros' },
            ], { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'back' });
        }, 700);
    }

    // Cada grupo lista as páginas; o botão "Voltar" retorna à escolha do grupo.
    _paginas(itens) {
        setTimeout(() => {
            this.showMenu(
                itens.map(([nome, icone, caminho]) => ({
                    text: nome,
                    icon: icone,
                    action: () => this._irPara(nome, this._href(caminho)),
                })),
                { text: 'Voltar', icon: 'fas fa-arrow-left', action: 'navegacao' }
            );
        }, 500);
    }

    handleNavInstitucional() {
        this.addMessage('Qual página institucional você quer abrir?');
        this._paginas([
            ['Início', 'fas fa-house', ''],
            ['Quem Somos', 'fas fa-landmark', 'pages/institucional/quem-somos'],
            ['Nossa História', 'fas fa-book-open', 'pages/institucional/nossa-historia'],
            ['Missão e Valores', 'fas fa-bullseye', 'pages/institucional/missao-valores'],
            ['Nossa Equipe', 'fas fa-id-badge', 'pages/institucional/equipe'],
            ['Instituidores', 'fas fa-building-columns', 'pages/institucional/instituidores'],
        ]);
    }

    handleNavAtuacao() {
        this.addMessage('Qual página sobre nossa atuação você quer abrir?');
        this._paginas([
            ['Projetos', 'fas fa-clipboard-list', 'pages/atuacao/projetos'],
            ['Capacitação', 'fas fa-graduation-cap', 'pages/atuacao/capacitacao'],
            ['Eventos', 'fas fa-calendar-days', 'pages/atuacao/eventos'],
            ['Parcerias', 'fas fa-handshake', 'pages/atuacao/parcerias'],
            ['Galeria', 'fas fa-images', 'pages/atuacao/galeria'],
        ]);
    }

    handleNavOutros() {
        this.addMessage('Qual destas páginas você quer abrir?');
        this._paginas([
            ['Transparência', 'fas fa-file-shield', 'pages/transparencia'],
            ['Notícias', 'fas fa-newspaper', 'pages/noticias'],
            ['Fale Conosco', 'fas fa-envelope', 'pages/contato/fale-conosco'],
            ['Imprensa', 'fas fa-microphone-lines', 'pages/contato/imprensa'],
        ]);
    }

    // ── Atalho: confirma a escolha e entrega o link da página ─
    _irPara(nomePagina, href) {
        this.addMessage(nomePagina, true);
        this.clearOptions();
        const typing = this.showTypingIndicator();
        setTimeout(() => {
            this.removeTypingIndicator(typing);
            this.addMessage(`Perfeito! Te levando para <strong>${nomePagina}</strong> 🚀`);
            setTimeout(() => this.addLinkMessage(`Abrir ${nomePagina}`, 'fas fa-arrow-right', href), 400);
            setTimeout(() => this.showBackToMenuOptions(), 1200);
        }, 700);
    }

    // (Navegação por cabeçalho — as demais páginas seguem acessíveis pelo menu do site)

    // ══════════════════════════════════════════════════════════
    //  UTILITÁRIOS
    // ══════════════════════════════════════════════════════════
    backToMenu() {
        this.addMessage('Voltando ao menu... 🏠');
        setTimeout(() => this.showInitialOptions(), 600);
    }

    showBackToMenuOptions() {
        this.showOptions([
            { text: 'Outra dúvida', icon: 'fas fa-comments', action: 'back' },
            {
                text: 'Encerrar',
                icon: 'fas fa-check-circle',
                action: () => {
                    this.addMessage('Encerrar', true);
                    this.clearOptions();
                    const typing = this.showTypingIndicator();
                    setTimeout(() => {
                        this.removeTypingIndicator(typing);
                        this.addMessage('Fico feliz em ter ajudado! 🔥 Até mais! 👋');
                        setTimeout(() => this.closeChat(), 2000);
                    }, 800);
                }
            }
        ]);
    }
}

// ===== INICIALIZAR CHATBOT =====
document.addEventListener('DOMContentLoaded', () => {
    new Chatbot();
    console.log('🤖 LuminIA — Guia de Ajuda da Fundação Fênix193 inicializada!');
});