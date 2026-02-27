class Consumer {
    constructor({ name, displayName = null, queue = null, queues = null, created = new Date(), x = 0, y = 0 }) {
        this.name = name;
        this.displayName = displayName || name;
        // Suporte a múltiplas filas: .queues é array; .queue legado vira [queue]
        this.queues = Array.isArray(queues) ? queues : (queue != null ? [queue] : []);
        this.created = created;
        this.x = x;
        this.y = y;
    }
}

