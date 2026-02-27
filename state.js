// Estado global do simulador

const state = {
    producers: {},
    exchanges: {},
    queues: {},
    consumers: {},
    bindings: [],
    messageIdCounter: 0,
    /** Índice do próximo consumer (round-robin) por fila: queueName -> index */
    queueNextConsumerIndex: {},
    elementPositions: {},
    autoLayout: true,
    nextX: 50,
    nextY: 50,
    producerNextY: 80,
    exchangeNextY: 80,
    queueNextY: 80,
    consumerNextY: 80,
    connectionMode: {
        active: false,
        sourceType: null,
        sourceName: null
    },
    editMode: {
        active: false,
        type: null,
        name: null
    },
    /** Zoom do canvas (1 = 100%) */
    sandboxZoom: 1,
    /** Pan do sandbox (arraste com botão do meio) */
    sandboxPan: { x: 0, y: 0 },
    /** Se o pan inicial (centro) já foi aplicado */
    sandboxPanInitialized: false
};

