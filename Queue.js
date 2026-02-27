class Queue {
    constructor({ name, displayName = null, messages = [], created = new Date(), x = 0, y = 0 }) {
        this.name = name;
        this.displayName = displayName || name;
        this.messages = messages;
        this.created = created;
        this.x = x;
        this.y = y;
    }
}

