// Zoom do canvas (0.25 a 2)
const SANDBOX_ZOOM_MIN = 0.25;
const SANDBOX_ZOOM_MAX = 2;
const SANDBOX_ZOOM_STEP = 0.25;

function getSandboxZoom() {
    return state.sandboxZoom ?? 1;
}

function sandboxApplyZoom() {
    const zoom = getSandboxZoom();
    const area = document.getElementById('sandboxArea');
    const wrapper = document.getElementById('sandboxZoomWrapper');
    const inner = document.getElementById('sandboxZoomInner');
    const sandbox = document.getElementById('sandbox');
    if (!area || !wrapper || !inner || !sandbox) return;

    const viewportW = area.clientWidth;
    const viewportH = area.clientHeight;

    // Sandbox em tamanho lógico: 4x a viewport para poder arrastar e "ganhar tela"
    const sandboxLogicalW = Math.max(viewportW / zoom, viewportW * 4);
    const sandboxLogicalH = Math.max(viewportH / zoom, viewportH * 4);
    sandbox.style.width = sandboxLogicalW + 'px';
    sandbox.style.height = sandboxLogicalH + 'px';
    sandbox.style.transform = 'scale(' + zoom + ')';
    sandbox.style.transformOrigin = '0 0';

    // Inner contém o sandbox escalado; assim ao arrastar você revela mais área
    inner.style.width = (sandboxLogicalW * zoom) + 'px';
    inner.style.height = (sandboxLogicalH * zoom) + 'px';

    // Posição inicial: centro do sandbox; depois usa o pan que o usuário fez
    if (!state.sandboxPanInitialized) {
        state.sandboxPan = {
            x: viewportW / 2 - (sandboxLogicalW * zoom) / 2,
            y: viewportH / 2 - (sandboxLogicalH * zoom) / 2
        };
        state.sandboxPanInitialized = true;
    }
    const pan = state.sandboxPan || { x: 0, y: 0 };
    inner.style.transform = 'translate(' + pan.x + 'px, ' + pan.y + 'px)';

    const label = document.getElementById('sandboxZoomLabel');
    if (label) label.textContent = Math.round(zoom * 100) + '%';
}

function sandboxZoomIn() {
    state.sandboxZoom = Math.min(SANDBOX_ZOOM_MAX, getSandboxZoom() + SANDBOX_ZOOM_STEP);
    sandboxApplyZoom();
}

function sandboxZoomOut() {
    state.sandboxZoom = Math.max(SANDBOX_ZOOM_MIN, getSandboxZoom() - SANDBOX_ZOOM_STEP);
    sandboxApplyZoom();
}

// Calcular coordenadas lógicas do centro visível do sandbox
function getViewportCenterLogical() {
    const zoom = getSandboxZoom();
    const area = document.getElementById('sandboxArea');
    if (!area) return { x: 0, y: 0 };

    const viewportW = area.clientWidth;
    const viewportH = area.clientHeight;
    const pan = state.sandboxPan || { x: 0, y: 0 };

    const centerScreenX = viewportW / 2;
    const centerScreenY = viewportH / 2;

    const logicalX = (centerScreenX - pan.x) / zoom;
    const logicalY = (centerScreenY - pan.y) / zoom;

    return { x: logicalX, y: logicalY };
}

// Centralizar a câmera em um ponto lógico (x, y) do sandbox
function centerSandboxOn(x, y) {
    const zoom = getSandboxZoom();
    const area = document.getElementById('sandboxArea');
    if (!area) return;

    const viewportW = area.clientWidth;
    const viewportH = area.clientHeight;

    const centerX = x;
    const centerY = y;

    state.sandboxPan = {
        x: viewportW / 2 - centerX * zoom,
        y: viewportH / 2 - centerY * zoom
    };
    state.sandboxPanInitialized = true;
    sandboxApplyZoom();
}

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    updateVisualization();
    updateSelects();
    setupSVG();
    sandboxApplyZoom();
});

// Configurar SVG para conexões
function setupSVG() {
    const svg = document.getElementById('connections');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '10');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '3');
    marker.setAttribute('orient', 'auto');
    
    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', '0 0, 10 3, 0 6');
    polygon.setAttribute('fill', '#999');
    marker.appendChild(polygon);
    defs.appendChild(marker);
    svg.appendChild(defs);
}

// Criar Producer
function createProducer() {
    try {
        const nameInput = document.getElementById('producerName');

        if (!nameInput) {
            return;
        }

        const name = nameInput.value.trim();

        if (!name) {
            return;
        }

        if (state.producers[name]) {
            return;
        }

        // Criar no centro visível do sandbox
        const center = getViewportCenterLogical();
        const position = {
            x: Math.max(0, center.x - 110),
            y: Math.max(0, center.y - 65)
        };
        state.producers[name] = new Producer({
            name: name,
            exchange: null, // Será conectado depois
            routingKey: '',
            created: new Date(),
            x: position.x,
            y: position.y
        });
        state.elementPositions[`producer_${name}`] = { x: position.x, y: position.y };

        nameInput.value = '';
        updateVisualization();
        updateSelects();
    } catch (error) {
        console.error('Erro ao criar producer:', error);
    }
}

// Helpers para nomes automáticos
function generateUniqueName(base, collection) {
    let index = 1;
    let name = `${base} ${index}`;
    while (collection[name]) {
        index++;
        name = `${base} ${index}`;
    }
    return name;
}

// Botões do footer - criação automática
function newProducer() {
    const name = generateUniqueName('Producer', state.producers);
    const center = getViewportCenterLogical();
    const position = {
        x: Math.max(0, center.x - 110),
        y: Math.max(0, center.y - 65)
    };

    state.producers[name] = new Producer({
        name,
        exchange: null,
        routingKey: '',
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`producer_${name}`] = { x: position.x, y: position.y };

    // Centralizar visão no novo producer
    centerSandboxOn(position.x + 110, position.y + 65);

    updateVisualization();
    updateSelects();
}

function newExchange() {
    const name = generateUniqueName('Exchange', state.exchanges);
    const type = 'direct';
    const center = getViewportCenterLogical();
    const position = {
        x: Math.max(0, center.x - 110),
        y: Math.max(0, center.y - 65)
    };

    state.exchanges[name] = new Exchange({
        name,
        type,
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`exchange_${name}`] = { x: position.x, y: position.y };

    centerSandboxOn(position.x + 110, position.y + 65);

    updateVisualization();
    updateSelects();
}

function newQueue() {
    const name = generateUniqueName('Queue', state.queues);
    const center = getViewportCenterLogical();
    const position = {
        x: Math.max(0, center.x - 110),
        y: Math.max(0, center.y - 65)
    };

    state.queues[name] = new Queue({
        name,
        messages: [],
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`queue_${name}`] = { x: position.x, y: position.y };

    centerSandboxOn(position.x + 110, position.y + 65);

    updateVisualization();
    updateSelects();
}

function newConsumer() {
    const name = generateUniqueName('Consumer', state.consumers);
    const center = getViewportCenterLogical();
    const position = {
        x: Math.max(0, center.x - 110),
        y: Math.max(0, center.y - 65)
    };

    state.consumers[name] = new Consumer({
        name,
        queue: null,
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`consumer_${name}`] = { x: position.x, y: position.y };

    centerSandboxOn(position.x + 110, position.y + 65);

    updateVisualization();
}

// Publicar mensagem do Producer
function publishFromProducer(producerName, contentOverride) {
    const producer = state.producers[producerName];
    if (!producer) return;

    if (!producer.exchange) {
        return;
    }

    let content = typeof contentOverride === 'string' ? contentOverride : null;
    if (!content) {
        const fallback = producer && typeof producer.defaultMessage === 'string'
            ? producer.defaultMessage.trim()
            : '';
        if (fallback) {
            content = fallback;
        }
    }
    if (!content) {
        addLog(`Erro: informe o conteúdo da mensagem (campo Mensagem no Producer ou no modal)`, 'error');
        return;
    }

    const exchange = state.exchanges[producer.exchange];
    if (!exchange) {
        return;
    }

    const message = {
        id: ++state.messageIdCounter,
        content: content,
        routingKey: producer.routingKey,
        exchange: producer.exchange,
        timestamp: new Date()
    };

    // 1) Animar Producer → Exchange (mensagem sempre sai do producer)
    animateMessageProducerToExchange(producerName, producer.exchange);
    // 2) Depois da animação (2s), na exchange: se não houver bind correspondente, mensagem morre na exchange
    setTimeout(() => {
        const matchingQueues = findMatchingQueues(producer.exchange, producer.routingKey, exchange.type);
        if (matchingQueues.length === 0) {
            addLog(`Aviso: Nenhuma queue com bind para routing key "${producer.routingKey}" - mensagem descartada na exchange`, 'warning');
            return;
        }
        animateMessage(producer.exchange, matchingQueues);
        // 3) Depois da animação exchange→queue (2.2s), adicionar à queue e entregar ao consumer
        setTimeout(() => {
            matchingQueues.forEach(queueName => {
                state.queues[queueName].messages.push({
                    ...message,
                    consumed: false
                });
            });
            updateVisualization();
            matchingQueues.forEach(queueName => deliverQueuedMessagesToConsumers(queueName));
        }, 2200);
    }, 2000);
}

// Atualizar nome exibido do Producer (campo Name do card)
function updateProducerName(producerName, value) {
    const producer = state.producers[producerName];
    if (!producer) return;
    producer.displayName = value;
}

// Atualizar routing key do Producer (campo Routing key do card)
function updateProducerRoutingKey(producerName, value) {
    const producer = state.producers[producerName];
    if (!producer) return;
    producer.routingKey = value;
}

// Publicar mensagem a partir do input de mensagem do card
function publishFromProducerCard(producerName) {
    const producer = state.producers[producerName];
    if (!producer) return;

    const input = document.getElementById(`producer_message_${producer.name}`);
    const inputContent = input ? input.value.trim() : '';
    const stored = (producer.defaultMessage || '').trim();
    const content = inputContent || stored;

    if (!content) {
        addLog(`Erro: Mensagem vazia para producer "${producerName}"`, 'error');
        return;
    }

    publishFromProducer(producerName, content);
    if (input) input.value = producer.defaultMessage || '';
}

// Atualizar nome exibido da Exchange (campo Name do card)
function updateExchangeName(exchangeName, value) {
    const exchange = state.exchanges[exchangeName];
    if (!exchange) return;
    exchange.displayName = value;
}

// Atualizar tipo da Exchange (select do card)
function updateExchangeType(exchangeName, value) {
    const exchange = state.exchanges[exchangeName];
    if (!exchange) return;
    exchange.type = value;
}

// Atualizar nome exibido da Queue (campo Name do card)
function updateQueueName(queueName, value) {
    const queue = state.queues[queueName];
    if (!queue) return;
    queue.displayName = value;
}

// Atualizar routing key do binding (exchange → queue) pelo input na conexão
function updateBindingRoutingKey(bindingIndex, value) {
    if (bindingIndex < 0 || bindingIndex >= state.bindings.length) return;
    state.bindings[bindingIndex].routingKey = value;
}

// Atualizar nome exibido do Consumer (campo Name do card)
function updateConsumerName(consumerName, value) {
    const consumer = state.consumers[consumerName];
    if (!consumer) return;
    consumer.displayName = value;
}

// Criar Exchange
function createExchange() {
    const name = document.getElementById('exchangeName').value.trim();
    const type = document.getElementById('exchangeType').value;

    if (!name) {
        return;
    }

    if (state.exchanges[name]) {
        return;
    }

    const position = getNextPosition('exchange');
    state.exchanges[name] = new Exchange({
        name: name,
        type: type,
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`exchange_${name}`] = { x: position.x, y: position.y };

    document.getElementById('exchangeName').value = '';
    updateVisualization();
    updateSelects();
}

// Criar Queue
function createQueue() {
    const name = document.getElementById('queueName').value.trim();

    if (!name) {
        return;
    }

    if (state.queues[name]) {
        return;
    }

    const position = getNextPosition('queue');
    state.queues[name] = new Queue({
        name: name,
        messages: [],
        created: new Date(),
        x: position.x,
        y: position.y
    });
    state.elementPositions[`queue_${name}`] = { x: position.x, y: position.y };

    document.getElementById('queueName').value = '';
    updateVisualization();
    updateSelects();
}

// Obter próxima posição (layout automático em "workflow" por tipo)
function getNextPosition(type) {
    if (state.autoLayout) {
        const columns = {
            producer: 80,
            exchange: 280,
            queue: 480,
            consumer: 680
        };

        if (type && columns[type]) {
            const yKey = `${type}NextY`;
            if (typeof state[yKey] !== 'number') {
                state[yKey] = 80;
            }
            const x = columns[type];
            const y = state[yKey];
            state[yKey] = y + 110;
            return { x, y };
        }

        const x = state.nextX;
        const y = state.nextY;
        state.nextX += 150;
        if (state.nextX > 800) {
            state.nextX = 50;
            state.nextY += 120;
        }
        return { x, y };
    }
    return { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 };
}

// Criar Binding (mantido para compatibilidade, mas na UI usamos Shift + clique)
function createBinding() {
    const exchangeName = document.getElementById('bindingExchange').value;
    const queueName = document.getElementById('bindingQueue').value;
    const routingKey = document.getElementById('routingKey').value.trim();

    if (!exchangeName || !queueName) {
        return;
    }

    createConnection('exchange', exchangeName, 'queue', queueName, routingKey);
    document.getElementById('routingKey').value = '';
}

// Iniciar modo de conexão
function startConnectionMode(elementType, elementName) {
    state.connectionMode.active = true;
    state.connectionMode.sourceType = elementType;
    state.connectionMode.sourceName = elementName;
    
    updateVisualization();
}

// Cancelar modo de conexão
function cancelConnectionMode() {
    state.connectionMode.active = false;
    state.connectionMode.sourceType = null;
    state.connectionMode.sourceName = null;
    clearConnectionPreview();
    updateVisualization();
}

// Completar conexão
function completeConnection(targetType, targetName) {
    const sourceType = state.connectionMode.sourceType;
    const sourceName = state.connectionMode.sourceName;

    if (sourceType === targetType && sourceName === targetName) {
        cancelConnectionMode();
        return;
    }

    // Producer -> Exchange
    if (sourceType === 'producer' && targetType === 'exchange') {
        if (state.producers[sourceName].exchange) {
            cancelConnectionMode();
            return;
        }
        state.producers[sourceName].exchange = targetName;
        state.producers[sourceName].routingKey = '';
        cancelConnectionMode();
        updateVisualization();
        return;
    }

    // Exchange -> Queue
    if (sourceType === 'exchange' && targetType === 'queue') {
        createConnection('exchange', sourceName, 'queue', targetName, '');
        cancelConnectionMode();
        return;
    }

    // Queue <-> Consumer
    if ((sourceType === 'queue' && targetType === 'consumer') ||
        (sourceType === 'consumer' && targetType === 'queue')) {
        const queueName = sourceType === 'queue' ? sourceName : targetName;
        const consumerName = sourceType === 'consumer' ? sourceName : targetName;

        const consumer = state.consumers[consumerName];
        if (!consumer) {
            cancelConnectionMode();
            return;
        }

        if (!Array.isArray(consumer.queues)) consumer.queues = consumer.queue != null ? [consumer.queue] : [];
        if (consumer.queues.includes(queueName)) {
            cancelConnectionMode();
            return;
        }
        consumer.queues.push(queueName);
        cancelConnectionMode();
        updateVisualization();

        // Se a queue já tem mensagens pendentes, começar a entregá-las imediatamente
        const queue = state.queues[queueName];
        if (queue && Array.isArray(queue.messages) && queue.messages.length > 0) {
            deliverQueuedMessagesToConsumers(queueName);
        }
        return;
    }

    // Outras combinações não permitidas
    cancelConnectionMode();
    // Conexão não permitida: ignorar silenciosamente
}

// Criar conexão Exchange -> Queue
function createConnection(sourceType, sourceName, targetType, targetName, routingKey) {
    if (sourceType === 'exchange' && targetType === 'queue') {
        const binding = new Connection({
            exchange: sourceName,
            queue: targetName,
            routingKey: routingKey || '',
            created: new Date()
        });

        const exists = state.bindings.some(b => 
            b.exchange === sourceName && 
            b.queue === targetName && 
            b.routingKey === routingKey
        );

        if (exists) {
            return;
        }

        state.bindings.push(binding);
        updateVisualization();
    }
}

// Publicar Mensagem
function publishMessage() {
    const exchangeName = document.getElementById('publishExchange').value;
    const routingKey = document.getElementById('publishRoutingKey').value.trim();
    const content = document.getElementById('messageContent').value.trim();

    if (!exchangeName) {
        addLog('Erro: Selecione uma exchange', 'error');
        return;
    }

    if (!content) {
        addLog('Erro: Conteúdo da mensagem é obrigatório', 'error');
        return;
    }

    const exchange = state.exchanges[exchangeName];
    if (!exchange) {
        addLog(`Erro: Exchange "${exchangeName}" não encontrada`, 'error');
        return;
    }

    const message = {
        id: ++state.messageIdCounter,
        content: content,
        routingKey: routingKey,
        exchange: exchangeName,
        timestamp: new Date()
    };

    const matchingQueues = findMatchingQueues(exchangeName, routingKey, exchange.type);

    if (matchingQueues.length === 0) {
        addLog(`Aviso: Nenhuma queue com bind para routing key "${routingKey}" - mensagem descartada na exchange`, 'warning');
        document.getElementById('messageContent').value = '';
        document.getElementById('publishRoutingKey').value = '';
        updateVisualization();
        return;
    }

    // Animar mensagem (exchange → queue); só depois do atraso adicionar à queue e entregar ao consumer
    animateMessage(exchangeName, matchingQueues);
    setTimeout(() => {
        matchingQueues.forEach(queueName => {
            state.queues[queueName].messages.push({
                ...message,
                consumed: false
            });
        });
        updateVisualization();
        matchingQueues.forEach(queueName => deliverQueuedMessagesToConsumers(queueName));

        document.getElementById('messageContent').value = '';
        document.getElementById('publishRoutingKey').value = '';
        updateVisualization();
        addLog(`Mensagem publicada: "${content.substring(0, 30)}..." → ${matchingQueues.length} queue(s)`, 'success');
    }, 2200);
}

// Animar mensagem do Producer até a Exchange (seguindo a linha tracejada, borda a borda)
function animateMessageProducerToExchange(producerName, exchangeName) {
    const producerEl = document.getElementById(`producer_${producerName}`);
    const exchangeEl = document.getElementById(`exchange_${exchangeName}`);
    if (!producerEl || !exchangeEl) return;

    const { x1, y1, x2, y2 } = getConnectionPoints(producerEl, exchangeEl);
    const sandbox = document.getElementById('sandbox');

    const particle = document.createElement('div');
    particle.className = 'message-particle';
    particle.style.left = x1 + 'px';
    particle.style.top = y1 + 'px';
    sandbox.appendChild(particle);

    requestAnimationFrame(() => {
        particle.style.transition = 'all 2s ease-in-out';
        particle.style.left = x2 + 'px';
        particle.style.top = y2 + 'px';
    });
    setTimeout(() => particle.remove(), 2200);
}

// Animar mensagem (Exchange → Queue, seguindo a linha tracejada, borda a borda)
function animateMessage(exchangeName, queueNames) {
    const exchange = state.exchanges[exchangeName];
    if (!exchange) return;

    const exchangeEl = document.getElementById(`exchange_${exchangeName}`);
    if (!exchangeEl) return;

    const sandbox = document.getElementById('sandbox');

    queueNames.forEach(queueName => {
        const queueEl = document.getElementById(`queue_${queueName}`);
        if (!queueEl) return;

        const { x1, y1, x2, y2 } = getConnectionPoints(exchangeEl, queueEl);

        const particle = document.createElement('div');
        particle.className = 'message-particle';
        particle.style.left = x1 + 'px';
        particle.style.top = y1 + 'px';
        sandbox.appendChild(particle);

        requestAnimationFrame(() => {
            particle.style.transition = 'all 2s ease-in-out';
            particle.style.left = x2 + 'px';
            particle.style.top = y2 + 'px';
        });
        setTimeout(() => particle.remove(), 2200);
    });
}

// Consumers conectados a uma queue
function getConsumersForQueue(queueName) {
    return Object.values(state.consumers)
        .filter(c => Array.isArray(c.queues) && c.queues.includes(queueName))
        .map(c => c.name);
}

// Animar mensagem da queue para o consumer (seguindo a linha tracejada, borda a borda)
function animateMessageQueueToConsumer(queueName, consumerName) {
    const queueEl = document.getElementById(`queue_${queueName}`);
    const consumerEl = document.getElementById(`consumer_${consumerName}`);
    if (!queueEl || !consumerEl) return;

    const { x1, y1, x2, y2 } = getConnectionPoints(queueEl, consumerEl);
    const sandbox = document.getElementById('sandbox');

    const particle = document.createElement('div');
    particle.className = 'message-particle';
    particle.style.left = x1 + 'px';
    particle.style.top = y1 + 'px';
    sandbox.appendChild(particle);

    requestAnimationFrame(() => {
        particle.style.transition = 'all 1.6s ease-in-out';
        particle.style.left = x2 + 'px';
        particle.style.top = y2 + 'px';
    });
    setTimeout(() => particle.remove(), 1800);
}

// Atraso (ms) antes de mover a mensagem da queue para o consumer (para acompanhar a animação)
const DELIVERY_ANIMATION_DELAY = 2400;

// Entregar mensagens não consumidas da queue aos consumers conectados.
// Uma mensagem por rodada, round-robin entre os consumers (como no RabbitMQ).
// Ex.: fila com A, B, C e 2 consumers (C1, C2): rodada 1 → A ao C1, rodada 2 → B ao C2, rodada 3 → C ao C1.
function deliverQueuedMessagesToConsumers(queueName) {
    const queue = state.queues[queueName];
    if (!queue) return;

    const consumers = getConsumersForQueue(queueName);
    if (consumers.length === 0) return;

    const unconsumed = queue.messages.filter(m => !m.consumed);
    if (unconsumed.length === 0) return;

    // Uma mensagem por rodada: próximo consumer em round-robin
    if (!state.queueNextConsumerIndex.hasOwnProperty(queueName)) {
        state.queueNextConsumerIndex[queueName] = 0;
    }
    const idx = state.queueNextConsumerIndex[queueName] % consumers.length;
    const consumerName = consumers[idx];
    state.queueNextConsumerIndex[queueName] = idx + 1;

    const msg = unconsumed[0];
    const toDeliver = [{ msg, consumerName }];
    animateMessageQueueToConsumer(queueName, consumerName);

    // Só depois do atraso: mover da queue para o consumer e atualizar UI
    setTimeout(() => {
        toDeliver.forEach(({ msg, consumerName }) => {
            const consumer = state.consumers[consumerName];
            if (consumer) {
                if (!Array.isArray(consumer.messages)) {
                    consumer.messages = [];
                }
                consumer.messages.push({
                    ...msg,
                    fromQueue: queueName
                });
            }
            msg.consumed = true;
            const preview = msg.content.length > 30 ? msg.content.substring(0, 30) + '...' : msg.content;
            addLog(`Mensagem entregue: "${preview}" → ${consumerName}`, 'success');
        });
        queue.messages = queue.messages.filter(m => !m.consumed);
        updateVisualization();
        // Se ainda há mensagens na fila, agenda próxima rodada (uma mensagem por vez)
        if (queue.messages.length > 0) {
            setTimeout(() => deliverQueuedMessagesToConsumers(queueName), DELIVERY_ANIMATION_DELAY);
        }
    }, DELIVERY_ANIMATION_DELAY);
}

// Encontrar queues que correspondem
function findMatchingQueues(exchangeName, routingKey, exchangeType) {
    const matchingQueues = [];

    state.bindings.forEach(binding => {
        if (binding.exchange !== exchangeName) return;

        let matches = false;

        switch (exchangeType) {
            case 'direct':
                matches = binding.routingKey === routingKey;
                break;
            case 'topic':
                matches = topicMatch(binding.routingKey, routingKey);
                break;
            case 'fanout':
                matches = true;
                break;
            case 'headers':
                matches = true;
                break;
        }

        if (matches) {
            matchingQueues.push(binding.queue);
        }
    });

    return [...new Set(matchingQueues)];
}

// Matching de topic patterns
function topicMatch(pattern, routingKey) {
    if (pattern === routingKey) return true;
    if (pattern === '#') return true;
    if (pattern === '*') return routingKey.length > 0;

    const patternParts = pattern.split('.');
    const keyParts = routingKey.split('.');

    if (patternParts.length !== keyParts.length && !pattern.includes('#')) {
        return false;
    }

    for (let i = 0; i < Math.max(patternParts.length, keyParts.length); i++) {
        const patternPart = patternParts[i];
        const keyPart = keyParts[i];

        if (patternPart === '#') return true;
        if (patternPart === '*') continue;
        if (patternPart !== keyPart) return false;
    }

    return true;
}

// Consumir Mensagem
function consumeMessage() {
    const queueName = document.getElementById('consumeQueue').value;

    if (!queueName) {
        addLog('Erro: Selecione uma queue', 'error');
        return;
    }

    const queue = state.queues[queueName];
    if (!queue) {
        addLog(`Erro: Queue "${queueName}" não encontrada`, 'error');
        return;
    }

    const messageIndex = queue.messages.findIndex(m => !m.consumed);

    if (messageIndex === -1) {
        addLog(`Aviso: Nenhuma mensagem disponível na queue "${queueName}"`, 'warning');
        return;
    }

    const message = queue.messages[messageIndex];
    message.consumed = true;

    updateVisualization();
    addLog(`Mensagem consumida: "${message.content.substring(0, 30)}..."`, 'success');
}

// Atualizar Visualização
function updateVisualization() {
    canvas.updateVisualization();
}

// Wrappers para delegar ao Canvas (mantêm API global)
function updateSandbox() {
    canvas.updateSandbox();
}

// Estado global para drag and drop
const dragState = {
    isDragging: false,
    element: null,
    type: null,
    name: null,
    initialX: 0,
    initialY: 0,
    offsetX: 0,
    offsetY: 0
};

// Preview visual da conexão (linha temporária com seta)
function updateConnectionPreview(event) {
    if (!state.connectionMode.active) {
        clearConnectionPreview();
        return;
    }

    const svg = document.getElementById('connections');
    const sandbox = document.getElementById('sandbox');
    if (!svg || !sandbox) return;

    const sourceType = state.connectionMode.sourceType;
    const sourceName = state.connectionMode.sourceName;
    if (!sourceType || !sourceName) return;

    const sourceEl = document.getElementById(`${sourceType}_${sourceName}`);
    if (!sourceEl) return;

    const sandboxRect = sandbox.getBoundingClientRect();
    const sourceRect = sourceEl.getBoundingClientRect();
    const zoom = getSandboxZoom();

    const x1 = (sourceRect.left - sandboxRect.left + sourceRect.width / 2) / zoom;
    const y1 = (sourceRect.top - sandboxRect.top + sourceRect.height / 2) / zoom;
    const x2 = (event.clientX - sandboxRect.left) / zoom;
    const y2 = (event.clientY - sandboxRect.top) / zoom;

    let line = svg.querySelector('.preview-connection');
    if (!line) {
        line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('class', 'connection-line preview-connection');
        line.setAttribute('marker-end', 'url(#arrowhead)');
        svg.appendChild(line);
    }

    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
}

function clearConnectionPreview() {
    const svg = document.getElementById('connections');
    if (!svg) return;
    const line = svg.querySelector('.preview-connection');
    if (line) {
        line.remove();
    }
}

// Setup Drag and Drop
function setupDragAndDrop(element, type, name) {
    // Verificar se já tem listener (usando data attribute)
    if (element.dataset.dragSetup === 'true') {
        return; // Já foi configurado
    }
    
    element.dataset.dragSetup = 'true';
    
    element.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return; // Apenas botão esquerdo
        if (e.target.classList.contains('publish-btn')) return; // Não arrastar ao clicar no botão
        // Não interferir em inputs/selects/textarea (permite edição)
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
        
        // Modo de conexão via Shift: clicar na origem com Shift pressionado
        if (e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            startConnectionMode(type, name);
            return;
        }

        if (state.connectionMode.active) return; // Não arrastar em modo de conexão
        
        e.preventDefault();
        e.stopPropagation();
        
        const sandbox = document.getElementById('sandbox');
        const sandboxRect = sandbox.getBoundingClientRect();
        const elementRect = element.getBoundingClientRect();
        
        dragState.isDragging = true;
        dragState.element = element;
        dragState.type = type;
        dragState.name = name;
        dragState.offsetX = e.clientX - elementRect.left;
        dragState.offsetY = e.clientY - elementRect.top;
        
        element.classList.add('dragging');
    });

    // Completar conexão ao soltar em outro elemento enquanto o modo de conexão estiver ativo
    element.addEventListener('mouseup', (e) => {
        if (!state.connectionMode.active) return;
        // Não completar conexão quando soltar em campos de formulário
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
        // Evitar conflito com drag normal (que já foi bloqueado em modo conexão)
        e.preventDefault();
        e.stopPropagation();
        completeConnection(type, name);
    });
}

// Event listeners globais para drag and drop
document.addEventListener('mousemove', (e) => {
    if (state.connectionMode.active && !dragState.isDragging) {
        updateConnectionPreview(e);
    }

    if (!dragState.isDragging || !dragState.element) return;
    
    const sandbox = document.getElementById('sandbox');
    const sandboxRect = sandbox.getBoundingClientRect();
    const zoom = getSandboxZoom();

    let currentX = (e.clientX - sandboxRect.left - dragState.offsetX) / zoom;
    let currentY = (e.clientY - sandboxRect.top - dragState.offsetY) / zoom;

    // Limitar dentro do sandbox (largura/altura aproximadas dos cards); usar tamanho lógico
    const elementWidth = 230;
    const elementHeight = 130;
    const logicalW = sandboxRect.width / zoom;
    const logicalH = sandboxRect.height / zoom;
    currentX = Math.max(0, Math.min(currentX, logicalW - elementWidth));
    currentY = Math.max(0, Math.min(currentY, logicalH - elementHeight));
    
    // Atualizar posição no estado
    if (dragState.type === 'producer') {
        state.producers[dragState.name].x = currentX;
        state.producers[dragState.name].y = currentY;
    } else if (dragState.type === 'exchange') {
        state.exchanges[dragState.name].x = currentX;
        state.exchanges[dragState.name].y = currentY;
    } else if (dragState.type === 'queue') {
        state.queues[dragState.name].x = currentX;
        state.queues[dragState.name].y = currentY;
    } else if (dragState.type === 'consumer') {
        state.consumers[dragState.name].x = currentX;
        state.consumers[dragState.name].y = currentY;
    }
    
    // Atualizar posição visual
    dragState.element.style.left = currentX + 'px';
    dragState.element.style.top = currentY + 'px';
    
    updateConnections();
});

document.addEventListener('mouseup', () => {
    if (dragState.isDragging) {
        dragState.isDragging = false;
        if (dragState.element) {
            dragState.element.classList.remove('dragging');
        }
        dragState.element = null;
        dragState.type = null;
        dragState.name = null;
    }
});

// Setup Double Click para conexão
function setupDoubleClick(element, type, name) {
    // Verificar se já tem listener
    if (element.dataset.doubleClickSetup === 'true') {
        return; // Já foi configurado
    }
    
    element.dataset.doubleClickSetup = 'true';
    
    let clickTimeout = null;
    let hasMoved = false;
    let mouseDownTime = 0;
    
    element.addEventListener('mousedown', (e) => {
        hasMoved = false;
        mouseDownTime = Date.now();
    });
    
    element.addEventListener('mousemove', (e) => {
        if (Date.now() - mouseDownTime > 50) { // Só considerar movimento após 50ms
            hasMoved = true;
        }
    });
    
    element.addEventListener('click', (e) => {
        if (e.target.classList.contains('publish-btn')) return; // Ignorar cliques no botão
        // Não usar double-click em campos de formulário
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

        if (dragState.isDragging || hasMoved) {
            // Se estava arrastando, não processar clique
            clickTimeout = null;
            return;
        }
        
        if (clickTimeout) {
            clearTimeout(clickTimeout);
            clickTimeout = null;
            // Duplo clique detectado -> abrir modal de edição
            e.preventDefault();
            e.stopPropagation();
            openEditModal(type, name);
        } else {
            clickTimeout = setTimeout(() => {
                clickTimeout = null;
            }, 300); // 300ms para detectar duplo clique
        }
    });
}

// Cancelar modo de conexão ao clicar fora
document.addEventListener('click', (e) => {
    // Não cancelar se estiver editando
    if (state.editMode.active) return;

    if (state.connectionMode.active && !e.target.closest('.producer-element, .exchange-element, .queue-element, .consumer-element')) {
        cancelConnectionMode();
    }
});

// ---- Edição de elementos (duplo clique) ----

function openEditModal(type, name) {
    state.editMode.active = true;
    state.editMode.type = type;
    state.editMode.name = name;

    const modal = document.getElementById('editModal');
    const title = document.getElementById('editTitle');
    const content = document.getElementById('editFields');

    title.textContent = `Editar ${type.charAt(0).toUpperCase() + type.slice(1)} "${name}"`;

    let html = '';

    // Campo de nome (editável para todos os tipos)
    html += `
        <div class="edit-row">
            <label>Nome</label>
            <input type="text" id="editName" value="${name}" />
        </div>
    `;

    if (type === 'producer') {
        const producer = state.producers[name];
        html += `
            <div class="edit-row">
                <label>Routing Key</label>
                <input type="text" id="editRoutingKey" value="${producer.routingKey || ''}" />
            </div>
            <div class="edit-row">
                <label>Mensagem</label>
                <textarea id="editProducerMessage" rows="3" placeholder="Digite a mensagem para este Producer...">${producer.defaultMessage || ''}</textarea>
            </div>
            <button type="button" class="edit-send-btn" onclick="sendFromEditProducer()">Disparar mensagem</button>
            <p class="edit-hint">Conexão com Exchange é feita segurando Shift e clicando primeiro no Producer e depois na Exchange.</p>
        `;
    } else if (type === 'exchange') {
        const exchange = state.exchanges[name];
        html += `
            <div class="edit-row">
                <label>Tipo</label>
                <select id="editExchangeType">
                    <option value="direct" ${exchange.type === 'direct' ? 'selected' : ''}>direct</option>
                    <option value="topic" ${exchange.type === 'topic' ? 'selected' : ''}>topic</option>
                    <option value="fanout" ${exchange.type === 'fanout' ? 'selected' : ''}>fanout</option>
                    <option value="headers" ${exchange.type === 'headers' ? 'selected' : ''}>headers</option>
                </select>
            </div>
        `;
    } else if (type === 'queue') {
        const queue = state.queues[name];
        const pendingCount = queue && Array.isArray(queue.messages)
            ? queue.messages.length
            : 0;
        html += `
            <p class="edit-hint">
                Esta queue possui <strong>${pendingCount}</strong> mensagem(ns) pendente(s).
            </p>
            <div style="margin-top: 8px; display: flex; justify-content: flex-end;">
                <button type="button"
                        onclick="clearQueueMessagesFromModal()"
                        style="background:#6c757d;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">
                    Limpar mensagens da queue
                </button>
            </div>
        `;
    } else if (type === 'consumer') {
        const consumer = state.consumers[name];
        html += `
            <div class="edit-row">
                <label>Filas conectadas</label>
                <input type="text" value="${(Array.isArray(consumer.queues) ? consumer.queues : (consumer.queue ? [consumer.queue] : [])).join(', ') || '(nenhuma)'}" disabled />
            </div>
            <p class="edit-hint">Conexão com Queues é feita segurando Shift e clicando primeiro na Queue e depois no Consumer (pode conectar a várias filas).</p>
            <div style="margin-top: 8px; display: flex; justify-content: flex-end;">
                <button type="button"
                        onclick="clearConsumerMessagesFromModal()"
                        style="background:#6c757d;color:#fff;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">
                    Limpar mensagens do consumer
                </button>
            </div>
        `;
    }

    content.innerHTML = html;
    modal.style.display = 'block';
}

function closeEditModal() {
    state.editMode.active = false;
    state.editMode.type = null;
    state.editMode.name = null;

    const modal = document.getElementById('editModal');
    modal.style.display = 'none';
}

// Excluir elemento atual (chamado pelo botão do modal)
function deleteCurrentElement() {
    const { type, name } = state.editMode;
    if (!type || !name) return;
    deleteElement(type, name);
    closeEditModal();
}

// Limpar mensagens pendentes de uma queue (a partir do modal)
function clearQueueMessagesFromModal() {
    const { type, name } = state.editMode;
    if (type !== 'queue' || !name) return;
    const queue = state.queues[name];
    if (!queue || !Array.isArray(queue.messages) || queue.messages.length === 0) return;
    queue.messages = [];
    updateVisualization();
    addLog(`Mensagens da queue "${name}" foram limpas`, 'info');
}

// Limpar mensagens já entregues/visualizadas de um consumer (a partir do modal)
function clearConsumerMessagesFromModal() {
    const { type, name } = state.editMode;
    if (type !== 'consumer' || !name) return;
    const consumer = state.consumers[name];
    if (!consumer) return;
    if (Array.isArray(consumer.messages) && consumer.messages.length > 0) {
        consumer.messages = [];
        updateVisualization();
        addLog(`Mensagens do consumer "${name}" foram limpas`, 'info');
    }
}

// Remove um elemento do state, DOM, bindings e conexões
function deleteElement(type, name) {
    const id = `${type}_${name}`;
    const el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);

    if (type === 'producer') {
        delete state.producers[name];
    } else if (type === 'exchange') {
        delete state.exchanges[name];
        state.bindings = state.bindings.filter(b => b.exchange !== name);
        Object.values(state.producers).forEach(p => {
            if (p.exchange === name) p.exchange = null;
        });
    } else if (type === 'queue') {
        delete state.queues[name];
        delete state.queueNextConsumerIndex[name];
        state.bindings = state.bindings.filter(b => b.queue !== name);
        Object.values(state.consumers).forEach(c => {
            if (Array.isArray(c.queues)) {
                c.queues = c.queues.filter(q => q !== name);
            } else if (c.queue === name) {
                c.queue = null;
            }
        });
    } else if (type === 'consumer') {
        delete state.consumers[name];
    }

    delete state.elementPositions[id];
    updateVisualization();
    updateSelects();
    setTimeout(updateConnections, 50);
    addLog(`"${name}" (${type}) excluído`, 'info');
}

function saveEditModal() {
    const { type, name } = state.editMode;
    if (!type || !name) {
        closeEditModal();
        return;
    }

    if (type === 'producer') {
        const nameInput = document.getElementById('editName');
        const rkInput = document.getElementById('editRoutingKey');
        const producer = state.producers[name];
        const msgTextarea = document.getElementById('editProducerMessage');

        if (producer) {
            // Atualizar routing key
            if (rkInput) {
                producer.routingKey = rkInput.value.trim();
            }

            // Atualizar mensagem padrão
            if (msgTextarea) {
                producer.defaultMessage = msgTextarea.value;
            }

            // Renomear producer se necessário
            if (nameInput) {
                const newName = nameInput.value.trim();
                if (newName && newName !== name) {
                    // Evitar conflito de nomes
                    if (!state.producers[newName]) {
                        // Mover no estado
                        delete state.producers[name];
                        producer.name = newName;
                        producer.displayName = newName;
                        state.producers[newName] = producer;

                        // Atualizar posições
                        const oldKey = `producer_${name}`;
                        const newKey = `producer_${newName}`;
                        if (state.elementPositions[oldKey]) {
                            state.elementPositions[newKey] = state.elementPositions[oldKey];
                            delete state.elementPositions[oldKey];
                        }

                        // Remover elemento DOM antigo, se existir
                        const oldEl = document.getElementById(oldKey);
                        if (oldEl && oldEl.parentNode) {
                            oldEl.parentNode.removeChild(oldEl);
                        }

                        // Atualizar connectionMode se estiver referenciando esse producer
                        if (state.connectionMode.sourceType === 'producer' &&
                            state.connectionMode.sourceName === name) {
                            state.connectionMode.sourceName = newName;
                        }
                    } else {
                        // Nome já existe: apenas ignora a troca de nome
                        console.warn(`Já existe um producer com o nome "${newName}"`);
                    }
                }
            }
        }
    } else if (type === 'exchange') {
        const nameInput = document.getElementById('editName');
        const select = document.getElementById('editExchangeType');
        const exchange = state.exchanges[name];

        if (exchange) {
            // Atualizar tipo
            if (select) {
                exchange.type = select.value;
            }

            // Renomear exchange se necessário
            if (nameInput) {
                const newName = nameInput.value.trim();
                if (newName && newName !== name) {
                    if (!state.exchanges[newName]) {
                        // mover no estado
                        delete state.exchanges[name];
                        exchange.name = newName;
                        exchange.displayName = newName;
                        state.exchanges[newName] = exchange;

                        // atualizar posições
                        const oldKey = `exchange_${name}`;
                        const newKey = `exchange_${newName}`;
                        if (state.elementPositions[oldKey]) {
                            state.elementPositions[newKey] = state.elementPositions[oldKey];
                            delete state.elementPositions[oldKey];
                        }

                        // remover elemento DOM antigo
                        const oldEl = document.getElementById(oldKey);
                        if (oldEl && oldEl.parentNode) {
                            oldEl.parentNode.removeChild(oldEl);
                        }

                        // atualizar producers conectados a essa exchange
                        Object.values(state.producers).forEach(p => {
                            if (p.exchange === name) {
                                p.exchange = newName;
                            }
                        });

                        // atualizar bindings
                        state.bindings.forEach(b => {
                            if (b.exchange === name) {
                                b.exchange = newName;
                            }
                        });

                        // atualizar connectionMode se necessário
                        if (state.connectionMode.sourceType === 'exchange' &&
                            state.connectionMode.sourceName === name) {
                            state.connectionMode.sourceName = newName;
                        }
                    } else {
                        console.warn(`Já existe uma exchange com o nome "${newName}"`);
                    }
                }
            }
        }
    } else if (type === 'queue') {
        const nameInput = document.getElementById('editName');
        const queue = state.queues[name];

        if (queue && nameInput) {
            const newName = nameInput.value.trim();
            if (newName && newName !== name) {
                if (!state.queues[newName]) {
                    // mover no estado
                    delete state.queues[name];
                    queue.name = newName;
                    queue.displayName = newName;
                    state.queues[newName] = queue;

                    // atualizar posições
                    const oldKey = `queue_${name}`;
                    const newKey = `queue_${newName}`;
                    if (state.elementPositions[oldKey]) {
                        state.elementPositions[newKey] = state.elementPositions[oldKey];
                        delete state.elementPositions[oldKey];
                    }

                    // remover elemento DOM antigo
                    const oldEl = document.getElementById(oldKey);
                    if (oldEl && oldEl.parentNode) {
                        oldEl.parentNode.removeChild(oldEl);
                    }

                    // atualizar bindings
                    state.bindings.forEach(b => {
                        if (b.queue === name) {
                            b.queue = newName;
                        }
                    });

                    // atualizar consumers conectados a essa queue
                    Object.values(state.consumers).forEach(c => {
                        if (Array.isArray(c.queues)) {
                            const i = c.queues.indexOf(name);
                            if (i !== -1) c.queues[i] = newName;
                        } else if (c.queue === name) {
                            c.queue = newName;
                        }
                    });

                    // atualizar connectionMode se necessário
                    if (state.connectionMode.sourceType === 'queue' &&
                        state.connectionMode.sourceName === name) {
                        state.connectionMode.sourceName = newName;
                    }
                } else {
                    console.warn(`Já existe uma queue com o nome "${newName}"`);
                }
            }
        }
    } else if (type === 'consumer') {
        const nameInput = document.getElementById('editName');
        const consumer = state.consumers[name];

        if (consumer && nameInput) {
            const newName = nameInput.value.trim();
            if (newName && newName !== name) {
                if (!state.consumers[newName]) {
                    // mover no estado
                    delete state.consumers[name];
                    consumer.name = newName;
                    consumer.displayName = newName;
                    state.consumers[newName] = consumer;

                    // atualizar posições
                    const oldKey = `consumer_${name}`;
                    const newKey = `consumer_${newName}`;
                    if (state.elementPositions[oldKey]) {
                        state.elementPositions[newKey] = state.elementPositions[oldKey];
                        delete state.elementPositions[oldKey];
                    }

                    // remover elemento DOM antigo
                    const oldEl = document.getElementById(oldKey);
                    if (oldEl && oldEl.parentNode) {
                        oldEl.parentNode.removeChild(oldEl);
                    }

                    // atualizar connectionMode se necessário
                    if (state.connectionMode.sourceType === 'consumer' &&
                        state.connectionMode.sourceName === name) {
                        state.connectionMode.sourceName = newName;
                    }
                } else {
                    console.warn(`Já existe um consumer com o nome "${newName}"`);
                }
            }
        }
    }

    closeEditModal();
    updateVisualization();
}

// Disparar mensagem a partir do modal de edição do Producer
function sendFromEditProducer() {
    const { type, name } = state.editMode;
    if (type !== 'producer' || !name) return;

    const textarea = document.getElementById('editProducerMessage');
    const raw = textarea ? textarea.value : '';
    const content = raw.trim();

    if (content) {
        const producer = state.producers[name];
        if (producer) {
            producer.defaultMessage = raw;
        }
        publishFromProducer(name, content);
    } else {
        // Se não tiver texto, fluxo sem prompt (addLog de erro)
        publishFromProducer(name);
    }
}

// Calcular pontos de conexão entre bordas (aproximado) com direção source -> target
function getConnectionPoints(sourceEl, targetEl) {
    const sandboxRect = document.getElementById('sandbox').getBoundingClientRect();
    const sRect = sourceEl.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();

    const x1c = sRect.left - sandboxRect.left + sRect.width / 2;
    const y1c = sRect.top - sandboxRect.top + sRect.height / 2;
    const x2c = tRect.left - sandboxRect.left + tRect.width / 2;
    const y2c = tRect.top - sandboxRect.top + tRect.height / 2;

    const dx = x2c - x1c;
    const dy = y2c - y1c;

    let x1, y1, x2, y2;

    // Se a conexão é mais horizontal do que vertical,
    // sai pelas bordas laterais; senão, pelas bordas superior/inferior.
    if (Math.abs(dx) >= Math.abs(dy)) {
        // Largamente horizontal
        if (dx >= 0) {
            // source à esquerda do target
            x1 = sRect.left - sandboxRect.left + sRect.width;
            y1 = y1c;
            x2 = tRect.left - sandboxRect.left;
            y2 = y2c;
        } else {
            // source à direita do target
            x1 = sRect.left - sandboxRect.left;
            y1 = y1c;
            x2 = tRect.left - sandboxRect.left + tRect.width;
            y2 = y2c;
        }
    } else {
        // Largamente vertical
        if (dy >= 0) {
            // source acima do target
            x1 = x1c;
            y1 = sRect.top - sandboxRect.top + sRect.height;
            x2 = x2c;
            y2 = tRect.top - sandboxRect.top;
        } else {
            // source abaixo do target
            x1 = x1c;
            y1 = sRect.top - sandboxRect.top;
            x2 = x2c;
            y2 = tRect.top - sandboxRect.top + tRect.height;
        }
    }

    const zoom = getSandboxZoom();
    return {
        x1: x1 / zoom,
        y1: y1 / zoom,
        x2: x2 / zoom,
        y2: y2 / zoom
    };
}

// Atualizar Conexões
function updateConnections() {
    canvas.updateConnections();
}

// Atualizar Selects
function updateSelects() {
    canvas.updateSelects();
}

function updateSelect(selectId, options) {
    const select = document.getElementById(selectId);
    if (!select) return; // Verificar se o elemento existe
    
    const currentValue = select.value;
    
    // Para producerExchange, manter o texto "-- Exchange --"
    const placeholder = selectId === 'producerExchange' ? '-- Exchange --' : '-- Selecione --';
    
    select.innerHTML = `<option value="">${placeholder}</option>` + 
        options.map(opt => `<option value="${opt}">${opt}</option>`).join('');
    
    if (options.includes(currentValue)) {
        select.value = currentValue;
    }
}

// Log de Eventos
function addLog(message, type = 'info') {
    const logContainer = document.getElementById('eventLog');
    const timestamp = new Date().toLocaleTimeString('pt-BR');
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry ${type}`;
    logEntry.textContent = `[${timestamp}] ${message}`;
    logContainer.insertBefore(logEntry, logContainer.firstChild);
    
    while (logContainer.children.length > 50) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

function clearLog() {
    document.getElementById('eventLog').innerHTML = '';
}

// Resetar Sandbox
function resetSandbox() {
    if (confirm('Tem certeza que deseja resetar o sandbox? Todos os elementos serão removidos.')) {
        state.producers = {};
        state.exchanges = {};
        state.queues = {};
        state.consumers = {};
        state.bindings = [];
        state.messageIdCounter = 0;
        state.elementPositions = {};
        state.nextX = 50;
        state.nextY = 50;
        state.producerNextY = 80;
        state.exchangeNextY = 80;
        state.queueNextY = 80;
        state.consumerNextY = 80;
        state.queueNextConsumerIndex = {};
        state.sandboxPanInitialized = false;
        document.getElementById('elements').innerHTML = '';
        document.getElementById('connections').innerHTML = '';
        setupSVG();
        updateVisualization();
        sandboxApplyZoom();
        clearLog();
    }
}

function clearAll() {
    resetSandbox();
}

function toggleAutoLayout() {
    state.autoLayout = !state.autoLayout;
    const btn = document.querySelector('.layout-btn');
    btn.textContent = state.autoLayout ? '📐 Auto Layout ON' : '📐 Auto Layout OFF';
    btn.style.background = state.autoLayout ? '#28a745' : '#6c757d';
}

function toggleHelp() {
    const modal = document.getElementById('helpModal');
    modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
}

// Fechar modal ao clicar fora
window.onclick = function(event) {
    const modal = document.getElementById('helpModal');
    if (event.target == modal) {
        modal.style.display = 'none';
    }
}

// Atualizar conexões e zoom quando a janela é redimensionada
window.addEventListener('resize', () => {
    setTimeout(updateConnections, 100);
    sandboxApplyZoom();
});

// Zoom com Ctrl + roda do mouse na área do sandbox
document.getElementById('sandboxArea')?.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    if (e.deltaY < 0) sandboxZoomIn();
    else if (e.deltaY > 0) sandboxZoomOut();
}, { passive: false });

// Pan (arrastar) do sandbox com botão do meio do mouse
const sandboxPanState = { active: false, startX: 0, startY: 0, startPanX: 0, startPanY: 0 };

function applySandboxPan() {
    const inner = document.getElementById('sandboxZoomInner');
    const pan = state.sandboxPan || { x: 0, y: 0 };
    if (inner) inner.style.transform = 'translate(' + pan.x + 'px, ' + pan.y + 'px)';
}

document.getElementById('sandboxZoomWrapper')?.addEventListener('mousedown', (e) => {
    if (e.button !== 1) return; // só botão do meio (scroll)
    e.preventDefault();
    sandboxPanState.active = true;
    sandboxPanState.startX = e.clientX;
    sandboxPanState.startY = e.clientY;
    sandboxPanState.startPanX = (state.sandboxPan && state.sandboxPan.x) || 0;
    sandboxPanState.startPanY = (state.sandboxPan && state.sandboxPan.y) || 0;
});

document.addEventListener('mousemove', (e) => {
    if (!sandboxPanState.active) return;
    e.preventDefault();
    document.body.style.cursor = 'grabbing';
    if (!state.sandboxPan) state.sandboxPan = { x: 0, y: 0 };
    state.sandboxPan.x = sandboxPanState.startPanX + (e.clientX - sandboxPanState.startX);
    state.sandboxPan.y = sandboxPanState.startPanY + (e.clientY - sandboxPanState.startY);
    applySandboxPan();
});

document.addEventListener('mouseup', (e) => {
    if (e.button === 1) {
        sandboxPanState.active = false;
        document.body.style.cursor = '';
    }
});
