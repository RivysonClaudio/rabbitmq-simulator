class Producer {
    constructor({ name, displayName = null, exchange = null, routingKey = '', defaultMessage = '', created = new Date(), x = 0, y = 0 }) {
        this.name = name;
        this.displayName = displayName || name;
        this.exchange = exchange;
        this.routingKey = routingKey;
        this.defaultMessage = defaultMessage || '';
        this.created = created;
        this.x = x;
        this.y = y;
    }
}

