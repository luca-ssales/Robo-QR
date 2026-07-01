let currentType = 'url';
let loadedLogo = null;
let historyItems = [];

window.addEventListener('load', () => {
    loadHistory();
    // Executa a validação e renderização inicial (vai começar vermelho pois está vazio)
    generateQR(); 
    setupEventListeners();
});

function setupEventListeners() {
    // Configuração das abas
    document.getElementById('tab-url').addEventListener('click', (e) => switchTab('url', 'Insira o endereço do site (ex: https://...)', e.target));
    document.getElementById('tab-text').addEventListener('click', (e) => switchTab('text', 'Digite seu texto personalizado aqui...', e.target));
    document.getElementById('tab-email').addEventListener('click', (e) => switchTab('email', 'Ex: contato@empresa.com', e.target));
    document.getElementById('tab-phone').addEventListener('click', (e) => switchTab('phone', 'Ex: +55 11 99999-9999', e.target));
    document.getElementById('tab-sms').addEventListener('click', (e) => switchTab('sms', 'Digite o número e a mensagem curta...', e.target));

    // REQUISITO CRÍTICO: Monitoramento em tempo real para alteração de cores Azul/Vermelho
    const dataInput = document.getElementById('qr-data');
    dataInput.addEventListener('input', () => {
        generateQR(false); 
    });

    // Escuta seletores de cores e sincroniza as bolhas visuais
    document.getElementById('fg-color').addEventListener('input', (e) => {
        document.getElementById('fg-bubble').style.backgroundColor = e.target.value;
        generateQR(false);
    });
    document.getElementById('bg-color').addEventListener('input', (e) => {
        document.getElementById('bg-bubble').style.backgroundColor = e.target.value;
        generateQR(false);
    });

    // Logo complementar
    document.getElementById('enable-logo').addEventListener('change', toggleLogoBox);
    document.getElementById('logo-input').addEventListener('change', handleLogoUpload);

    // Ações de exportação e histórico
    document.getElementById('generate-btn').addEventListener('click', forceSaveHistory);
    document.getElementById('download-png').addEventListener('click', () => downloadQR('png'));
    document.getElementById('download-jpg').addEventListener('click', () => downloadQR('jpg'));
    document.getElementById('download-svg').addEventListener('click', downloadSVG);
    document.getElementById('copy-clipboard').addEventListener('click', copyToClipboard);
}

function switchTab(type, placeholderText, targetBtn) {
    currentType = type;
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    targetBtn.classList.add('active');

    const label = document.getElementById('input-label');
    const input = document.getElementById('qr-data');
    
    if (type === 'url') label.innerText = 'Insira o endereço do site:';
    if (type === 'text') label.innerText = 'Insira seu texto:';
    if (type === 'email') label.innerText = 'Insira o endereço de email:';
    if (type === 'phone') label.innerText = 'Insira o número de telefone:';
    if (type === 'sms') label.innerText = 'Insira o número e dados do SMS:';

    input.placeholder = placeholderText;
    input.value = ''; // Limpa para disparar o estado vazio imediatamente
    
    generateQR(false);
}

function toggleLogoBox() {
    const checkbox = document.getElementById('enable-logo');
    const box = document.getElementById('logo-box');
    if (checkbox.checked) {
        box.classList.add('active');
    } else {
        box.classList.remove('active');
        loadedLogo = null;
        generateQR(false);
    }
}

function handleLogoUpload() {
    const input = document.getElementById('logo-input');
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                loadedLogo = img;
                generateQR(true);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

// FUNÇÃO MESTRA: Controla a geração do QR e a alternância dinâmica de cores do layout (Azul vs Vermelho)
function generateQR(triggerPulse = false) {
    const dataValue = document.getElementById('qr-data').value;
    const container = document.getElementById('main-container');
    const canvas = document.getElementById('qr-canvas');
    const msgBox = document.getElementById('robot-msg');

    // REGRA DE NEGÓCIO: Se o campo estiver totalmente limpo/vazio -> TUDO FICA VERMELHO
    if (!dataValue || dataValue.trim() === '') {
        container.classList.add('state-empty'); // Ativa o tema CSS Vermelho instantaneamente
        msgBox.innerText = 'Bip bop... Alerta vermelho: nenhum dado inserido para codificar!';
        
        // Limpa o canvas graficamente enquanto estiver vazio
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    // REGRA DE NEGÓCIO: Se houver conteúdo -> VOLTA A FICAR TUDO AZUL NORMAL
    container.classList.remove('state-empty'); // Remove a classe e o CSS volta para o azul padrão
    msgBox.innerText = 'Sincronizado! O núcleo do Robô processou e gerou seu QR Code com sucesso.';

    const fgColor = document.getElementById('fg-color').value;
    const bgColor = document.getElementById('bg-color').value;

    const options = {
        width: 300,
        margin: 1,
        errorCorrectionLevel: 'H',
        color: {
            dark: fgColor,
            light: bgColor
        }
    };

    QRCode.toCanvas(canvas, dataValue, options, function (error) {
        if (error) {
            console.error(error);
            return;
        }

        if (triggerPulse) {
            const frame = document.getElementById('qr-frame-box');
            frame.classList.remove('pulse');
            void frame.offsetWidth; 
            frame.classList.add('pulse');
        }

        // Insere a logo se o checkbox e a imagem existirem
        if (document.getElementById('enable-logo').checked && loadedLogo) {
            const ctx = canvas.getContext('2d');
            const logoSize = 60; 
            const x = (canvas.width - logoSize) / 2;
            const y = (canvas.height - logoSize) / 2;
            
            ctx.fillStyle = bgColor;
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(x - 4, y - 4, logoSize + 8, logoSize + 8, 6);
            } else {
                ctx.rect(x - 4, y - 4, logoSize + 8, logoSize + 8);
            }
            ctx.fill();
            ctx.drawImage(loadedLogo, x, y, logoSize, logoSize);
        }
    });
}

function copyToClipboard() {
    const canvas = document.getElementById('qr-canvas');
    const dataValue = document.getElementById('qr-data').value;

    if (!dataValue || dataValue.trim() === '') {
        triggerFieldShake();
        return;
    }

    canvas.toBlob(function(blob) {
        if (!blob) return;
        navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
        ]).then(() => {
            document.getElementById('robot-msg').innerText = 'Bip bop! Imagem copiada para a Área de Transferência!';
            generateQR(true);
        }).catch(() => {
            triggerFieldShake();
        });
    }, 'image/png');
}

function downloadSVG() {
    const dataValue = document.getElementById('qr-data').value;
    const fgColor = document.getElementById('fg-color').value;
    const bgColor = document.getElementById('bg-color').value;

    if (!dataValue || dataValue.trim() === '') {
        triggerFieldShake();
        return;
    }

    const options = {
        type: 'svg',
        margin: 1,
        errorCorrectionLevel: 'H',
        color: { dark: fgColor, light: bgColor }
    };

    QRCode.toString(dataValue, options, function (err, svgString) {
        if (err) return;
        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `robo-qrcode-${currentType}.svg`;
        link.click();
        URL.revokeObjectURL(url);
    });
}

function downloadQR(format) {
    const canvas = document.getElementById('qr-canvas');
    const dataValue = document.getElementById('qr-data').value;
    
    if (!dataValue || dataValue.trim() === '') {
        triggerFieldShake();
        return;
    }

    const link = document.createElement('a');
    link.download = `robo-qrcode-${currentType}.${format}`;
    link.href = canvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`);
    link.click();
    addToHistory(dataValue, currentType);
}

function triggerFieldShake() {
    const container = document.getElementById('input-container');
    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 450);
}

function forceSaveHistory() {
    const dataValue = document.getElementById('qr-data').value;
    if (!dataValue || dataValue.trim() === '') {
        triggerFieldShake();
        return;
    }
    addToHistory(dataValue, currentType);
    generateQR(true);
}

function addToHistory(value, type) {
    if (historyItems.length > 0 && historyItems[0].value === value && historyItems[0].type === type) return; 

    const item = { id: Date.now(), value: value, type: type };
    historyItems.unshift(item);
    if (historyItems.length > 5) historyItems.pop();

    localStorage.setItem('robo_qr_history_v2', JSON.stringify(historyItems));
    renderHistory();
}

function loadHistory() {
    const local = localStorage.getItem('robo_qr_history_v2');
    if (local) {
        try {
            historyItems = JSON.parse(local);
            renderHistory();
        } catch(e) {
            historyItems = [];
        }
    }
}

function renderHistory() {
    const listContainer = document.getElementById('history-list');
    if (historyItems.length === 0) {
        listContainer.innerHTML = '<p class="empty-history">Nenhum QR Code salvo recentemente no navegador.</p>';
        return;
    }

    listContainer.innerHTML = '';
    historyItems.forEach(item => {
        const row = document.createElement('div');
        row.className = 'history-item';
        row.innerHTML = `
            <div class="history-info">
                <span class="history-type">${item.type}</span>
                <span class="history-text-val" title="${item.value}">${item.value}</span>
            </div>
            <div class="history-actions">
                <button class="hist-btn load" data-id="${item.id}">Carregar</button>
                <button class="hist-btn delete" data-id="${item.id}">Excluir</button>
            </div>
        `;
        listContainer.appendChild(row);
    });

    listContainer.querySelectorAll('.hist-btn.load').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.getAttribute('data-id'));
            const found = historyItems.find(i => i.id === id);
            if (found) {
                document.getElementById('qr-data').value = found.value;
                const tabBtn = document.getElementById(`tab-${found.type}`);
                if (tabBtn) switchTab(found.type, '', tabBtn);
                document.getElementById('qr-data').value = found.value;
                generateQR(true);
            }
        });
    });

    listContainer.querySelectorAll('.hist-btn.delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.getAttribute('data-id'));
            historyItems = historyItems.filter(i => i.id !== id);
            localStorage.setItem('robo_qr_history_v2', JSON.stringify(historyItems));
            renderHistory();
        });
    });
}
