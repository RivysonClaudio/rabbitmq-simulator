class Canvas {
    updateVisualization() {
        this.updateSandbox();
        this.updateConnections();
        this.updateSelects();
    }

    updateSandbox() {
        const container = document.getElementById('elements');
        const emptySandbox = document.getElementById('emptySandbox');
        
        const hasElements =
            Object.keys(state.producers).length > 0 ||
            Object.keys(state.exchanges).length > 0 ||
            Object.keys(state.queues).length > 0 ||
            Object.keys(state.consumers).length > 0;
        emptySandbox.style.display = hasElements ? 'none' : 'block';

        // Renderizar Producers
        Object.values(state.producers).forEach(producer => {
            let el = document.getElementById(`producer_${producer.name}`);
            if (!el) {
                el = document.createElement('div');
                el.id = `producer_${producer.name}`;
                el.className = 'producer-element';
                setupDragAndDrop(el, 'producer', producer.name);
                setupDoubleClick(el, 'producer', producer.name);
                container.appendChild(el);
            }
            el.style.left = producer.x + 'px';
            el.style.top = producer.y + 'px';
            
            // Verificar se está em modo de conexão
            const isConnecting = state.connectionMode.active && 
                                state.connectionMode.sourceType === 'producer' && 
                                state.connectionMode.sourceName === producer.name;
            el.classList.toggle('connecting', isConnecting);

            const displayName = producer.displayName || producer.name;
            const exchangeInfo = producer.exchange ? `→ ${producer.exchange}` : '(não conectado)';
            el.innerHTML = `
                <div class="name">Producer</div>
                <div class="target">
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Name" 
                            value="${displayName}" 
                            disabled
                        />
                    </div>
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Routing key" 
                            value="${producer.routingKey || ''}" 
                            disabled
                        />
                    </div>
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Message" 
                            id="producer_message_${producer.name}"
                            value="${producer.defaultMessage || ''}"
                            disabled
                        />
                    </div>
                    <div style="font-size:10px;color:#9ca3af;">${exchangeInfo}</div>
                </div>
                ${producer.exchange ? `<button class="publish-btn" onclick="publishFromProducerCard('${producer.name}')">Publish</button>` : ''}
            `;
        });

        // Renderizar Consumers
        Object.values(state.consumers).forEach(consumer => {
            let el = document.getElementById(`consumer_${consumer.name}`);
            if (!el) {
                el = document.createElement('div');
                el.id = `consumer_${consumer.name}`;
                el.className = 'consumer-element';
                setupDragAndDrop(el, 'consumer', consumer.name);
                setupDoubleClick(el, 'consumer', consumer.name);
                container.appendChild(el);
            }
            el.style.left = consumer.x + 'px';
            el.style.top = consumer.y + 'px';

            const isConnecting = state.connectionMode.active &&
                                 state.connectionMode.sourceType === 'consumer' &&
                                 state.connectionMode.sourceName === consumer.name;
            el.classList.toggle('connecting', isConnecting);

            const displayName = consumer.displayName || consumer.name;
            const qList = Array.isArray(consumer.queues) ? consumer.queues : (consumer.queue ? [consumer.queue] : []);
            const queueInfo = qList.length ? `Queues: ${qList.join(', ')}` : 'Not connected';
            const receivedMessages = Array.isArray(consumer.messages) ? consumer.messages.slice(-5) : [];
            const receivedHtml = receivedMessages.length
                ? receivedMessages.map(m => `
                    <div class="queue-message consumer-message">
                        <span class="queue-message-status">✓</span>
                        <span class="queue-message-content">${m.content}</span>
                    </div>
                `).join('')
                : `<div class="queue-message empty">No consumed messages</div>`;

            el.innerHTML = `
                <div class="name">Consumer</div>
                <div class="target">
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Name" 
                            value="${displayName}" 
                            disabled
                        />
                    </div>
                    <div class="consumer-queue-info">${queueInfo}</div>
                    <div class="queue-messages" style="margin-top:4px;">
                        ${receivedHtml}
                    </div>
                </div>
            `;
        });

        // Renderizar Exchanges
        Object.values(state.exchanges).forEach(exchange => {
            let el = document.getElementById(`exchange_${exchange.name}`);
            if (!el) {
                el = document.createElement('div');
                el.id = `exchange_${exchange.name}`;
                el.className = 'exchange-element';
                setupDragAndDrop(el, 'exchange', exchange.name);
                setupDoubleClick(el, 'exchange', exchange.name);
                container.appendChild(el);
            }
            el.style.left = exchange.x + 'px';
            el.style.top = exchange.y + 'px';
            
            // Verificar se está em modo de conexão
            const isConnecting = state.connectionMode.active && 
                                state.connectionMode.sourceType === 'exchange' && 
                                state.connectionMode.sourceName === exchange.name;
            el.classList.toggle('connecting', isConnecting);

            const displayName = exchange.displayName || exchange.name;
            el.innerHTML = `
                <div class="name">Exchange</div>
                <div class="type">
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Name" 
                            value="${displayName}" 
                            disabled
                        />
                    </div>
                    <div>
                        <select 
                            class="exchange-select" 
                            disabled
                        >
                            <option value="direct" ${exchange.type === 'direct' ? 'selected' : ''}>direct</option>
                            <option value="topic" ${exchange.type === 'topic' ? 'selected' : ''}>topic</option>
                            <option value="fanout" ${exchange.type === 'fanout' ? 'selected' : ''}>fanout</option>
                            <option value="headers" ${exchange.type === 'headers' ? 'selected' : ''}>headers</option>
                        </select>
                    </div>
                </div>
            `;
        });

        // Renderizar Queues
        Object.values(state.queues).forEach(queue => {
            let el = document.getElementById(`queue_${queue.name}`);
            if (!el) {
                el = document.createElement('div');
                el.id = `queue_${queue.name}`;
                el.className = 'queue-element';
                setupDragAndDrop(el, 'queue', queue.name);
                setupDoubleClick(el, 'queue', queue.name);
                container.appendChild(el);
            }
            el.style.left = queue.x + 'px';
            el.style.top = queue.y + 'px';
            
            const pendingCount = queue.messages.filter(m => !m.consumed).length;
            el.classList.toggle('has-messages', pendingCount > 0);
            
            // Verificar se está em modo de conexão
            const isConnecting = state.connectionMode.active && 
                                state.connectionMode.sourceType === 'queue' && 
                                state.connectionMode.sourceName === queue.name;
            el.classList.toggle('connecting', isConnecting);

            const displayName = queue.displayName || queue.name;
            const recentMessages = queue.messages.slice(-5);
            const messagesHtml = recentMessages.length
                ? recentMessages.map(m => `
                    <div class="queue-message ${m.consumed ? 'consumed' : 'pending'}">
                        <span class="queue-message-status">${m.consumed ? '✓' : '•'}</span>
                        <span class="queue-message-content">${m.content}</span>
                    </div>
                `).join('')
                : `<div class="queue-message empty">No messages</div>`;

            el.innerHTML = `
                <div class="name">Queue</div>
                <div class="queue-body">
                    <div style="margin-bottom:4px;">
                        <input 
                            type="text" 
                            class="producer-input" 
                            placeholder="Name" 
                            value="${displayName}" 
                            disabled
                        />
                    </div>
                    <div class="queue-messages">
                        ${messagesHtml}
                    </div>
                    <div class="queue-count">${pendingCount} pending</div>
                </div>
            `;
        });
    }

    updateConnections() {
        const svg = document.getElementById('connections');
        const existingLines = svg.querySelectorAll('.connection-line:not(.preview-connection)');
        existingLines.forEach(line => line.remove());

        // Conexões de Producers para Exchanges
        Object.values(state.producers).forEach(producer => {
            if (!producer.exchange) return; // Producer não conectado
            const exchange = state.exchanges[producer.exchange];
            if (!exchange) return;

            const producerEl = document.getElementById(`producer_${producer.name}`);
            const exchangeEl = document.getElementById(`exchange_${exchange.name}`);
            
            if (!producerEl || !exchangeEl) return;

            const { x1, y1, x2, y2 } = getConnectionPoints(producerEl, exchangeEl);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('class', 'connection-line producer-connection');
            line.setAttribute('marker-end', 'url(#arrowhead)');
            
            svg.appendChild(line);
        });

        // Conexões de Queues para Consumers (um consumer pode estar em várias filas)
        Object.values(state.consumers).forEach(consumer => {
            const qList = Array.isArray(consumer.queues) ? consumer.queues : (consumer.queue != null ? [consumer.queue] : []);
            qList.forEach(queueName => {
                const queue = state.queues[queueName];
                if (!queue) return;

                const queueEl = document.getElementById(`queue_${queue.name}`);
                const consumerEl = document.getElementById(`consumer_${consumer.name}`);

                if (!queueEl || !consumerEl) return;

                const { x1, y1, x2, y2 } = getConnectionPoints(queueEl, consumerEl);

                const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                line.setAttribute('x1', x1);
                line.setAttribute('y1', y1);
                line.setAttribute('x2', x2);
                line.setAttribute('y2', y2);
                line.setAttribute('class', 'connection-line consumer-connection');
                line.setAttribute('marker-end', 'url(#arrowhead)');

                svg.appendChild(line);
            });
        });

        // Conexões de Exchanges para Queues (Bindings)
        const labelsContainer = document.getElementById('connectionLabels');
        if (labelsContainer) labelsContainer.innerHTML = '';

        state.bindings.forEach((binding, bindingIndex) => {
            const exchange = state.exchanges[binding.exchange];
            const queue = state.queues[binding.queue];
            
            if (!exchange || !queue) return;

            const exchangeEl = document.getElementById(`exchange_${exchange.name}`);
            const queueEl = document.getElementById(`queue_${queue.name}`);
            
            if (!exchangeEl || !queueEl) return;

            const { x1, y1, x2, y2 } = getConnectionPoints(exchangeEl, queueEl);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('class', 'connection-line');
            line.setAttribute('data-routing-key', binding.routingKey || '*');
            line.setAttribute('marker-end', 'url(#arrowhead)');
            svg.appendChild(line);

            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const wrap = document.createElement('div');
            wrap.className = 'bind-label-wrap';
            wrap.style.left = midX + 'px';
            wrap.style.top = midY + 'px';
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'bind-input';
            input.placeholder = 'bind';
            input.value = binding.routingKey || '';
            input.addEventListener('input', () => updateBindingRoutingKey(bindingIndex, input.value));
            input.addEventListener('change', () => updateBindingRoutingKey(bindingIndex, input.value.trim()));
            wrap.appendChild(input);
            if (labelsContainer) labelsContainer.appendChild(wrap);
        });
    }

    updateSelects() {
        updateSelect('bindingExchange', Object.keys(state.exchanges));
        updateSelect('bindingQueue', Object.keys(state.queues));
        updateSelect('publishExchange', Object.keys(state.exchanges));
        updateSelect('consumeQueue', Object.keys(state.queues));
    }
}

const canvas = new Canvas();

