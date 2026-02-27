class Connection {
    constructor({ exchange, queue, routingKey = '', created = new Date() }) {
        this.exchange = exchange;
        this.queue = queue;
        this.routingKey = routingKey;
        this.created = created;
    }
}

