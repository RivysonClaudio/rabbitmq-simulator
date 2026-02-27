class Exchange {
    constructor({ name, displayName = null, type = 'direct', created = new Date(), x = 0, y = 0 }) {
        this.name = name;
        this.displayName = displayName || name;
        this.type = type;
        this.created = created;
        this.x = x;
        this.y = y;
    }
}

