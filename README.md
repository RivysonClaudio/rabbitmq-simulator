# RabbitMQ Simulator

Uma sandbox visual em HTML/CSS/JS para **entender e demonstrar RabbitMQ** de forma interativa:

- Crie **Producers**, **Exchanges**, **Queues** e **Consumers**
- Conecte tudo com **bindings** (routing key)
- Publique mensagens e veja o fluxo **animado** passando pelos componentes
- Simule **tipos de exchange** (`direct`, `topic`, `fanout`, `headers`)
- Controle **zoom** e **pan** do canvas como em ferramentas de diagramação

---

## 🔍 Visão geral

Este projeto não é um RabbitMQ real, mas um **simulador visual** para:

- Explicar conceitos de mensageria para time/cliente
- Demonstrar cenários de roteamento
- Brincar com fluxos de mensagens sem subir nenhum broker

Tudo roda 100% em **front-end**, apenas abrindo o `index.html` no navegador.

---

## 🚀 Como rodar

Não há dependências externas.

1. Clone / baixe o repositório  
2. Abra o arquivo `index.html` diretamente no navegador  
   - ou sirva com algum server estático simples, por exemplo:

```bash
# dentro da pasta do projeto
python -m http.server 8000
# depois abra http://localhost:8000
```

---

## 🧩 Conceitos simulados

O simulador modela os principais componentes do RabbitMQ:

- **Producer**
  - Envia mensagens para uma **Exchange**
  - Define **routing key** e mensagem padrão

- **Exchange**
  - Tipos suportados:
    - `direct`
    - `topic`
    - `fanout`
    - `headers` (simulado de forma simplificada)
  - Recebe mensagens de Producers e as roteia para Queues

- **Queue**
  - Armazena mensagens pendentes de entrega
  - Entrega para Consumers conectados
  - Tratamento de múltiplos consumers com **round-robin**

- **Consumer**
  - Pode estar conectado a **várias queues**
  - Recebe mensagens distribuídas de forma balanceada (round-robin por fila)

---

## 🎮 Como usar (passo a passo)

### 1. Criar elementos

Use os botões do footer:

- `New Producer`
- `New Exchange`
- `New Queue`
- `New Consumer`

Cada novo elemento é criado **no centro da área visível** do canvas.

### 2. Conectar elementos (bindings)

Conexões são sempre feitas com **Shift + clique**:

- **Producer → Exchange**
  - Segure **Shift**
  - Clique no **Producer**
  - Depois clique na **Exchange**
- **Exchange → Queue**
  - Segure **Shift**
  - Clique na **Exchange**
  - Depois clique na **Queue**
- **Queue ↔ Consumer**
  - Segure **Shift**
  - Clique na **Queue**
  - Depois clique no **Consumer**
  - Um mesmo Consumer pode ser ligado a várias Queues

As conexões aparecem como **linhas tracejadas cinzas** com setas.

### 3. Configurar elementos (modal de edição)

- **Duplo clique** em qualquer card abre a **modal de edição**:
  - Producer:
    - Nome
    - Routing key
    - Mensagem padrão (defaultMessage)
    - Botão “Disparar mensagem”
  - Exchange:
    - Nome
    - Tipo (`direct`, `topic`, `fanout`, `headers`)
  - Queue:
    - Nome
    - Quantidade de mensagens pendentes
    - Botão **“Limpar mensagens da queue”**
  - Consumer:
    - Nome
    - Lista de queues conectadas
    - Botão **“Limpar mensagens do consumer”**

Também é possível **excluir** qualquer elemento pela modal (botão “Excluir”).

### 4. Publicar mensagens

Existem duas formas principais:

- **Pelo card do Producer**
  1. Configure:
     - Exchange conectada (via Shift + clique)
     - Routing key
     - Mensagem padrão (via modal)
  2. Clique no botão **“Publish”** do Producer  
     - Usa o texto do input de mensagem (se houver)  
     - Caso contrário, usa a **mensagem padrão** do Producer

- **Pelo painel de publicação global**
  - Selecione uma Exchange
  - Informe `routing key` e `mensagem`
  - Clique em **Publicar**

### 5. Entrega para Consumers

- Quando uma mensagem chega a uma Queue:
  - Fica armazenada como pendente
  - Quando há Consumers conectados, a fila entrega:
    - **Uma mensagem por rodada** por fila
    - Escolhendo o próximo Consumer em **round-robin**

- Se você conectar um Consumer em uma Queue que **já tem mensagens**:
  - O simulador chama imediatamente `deliverQueuedMessagesToConsumers`
  - As mensagens pendentes começam a sair **na hora**, sem precisar publicar outra mensagem

---

## 🧭 Controles do canvas

- **Zoom**
  - Botões `−` e `+` na parte superior direita do canvas
  - **Ctrl + scroll** do mouse sobre o canvas
  - Zoom entre 25% e 200%

- **Pan (arrastar o canvas)**
  - Clique e segure o **botão do meio** do mouse (scroll)
  - Arraste para mover a “câmera” pelo canvas
  - O canvas lógico é maior que a tela (4x), então você pode explorar bem o espaço

- **Drag & drop dos elementos**
  - Clique e arraste com o botão esquerdo em qualquer card
  - Inputs, selects e botões **não iniciam drag** (para não atrapalhar edição)

---

## 📐 Regras de roteamento simuladas

- **Direct**
  - Entrega a Queues cujos **bindings** têm routing key **exatamente igual** à da mensagem.

- **Topic**
  - Suporta `*` (uma palavra) e `#` (múltiplas palavras) no padrão da routing key.

- **Fanout**
  - Ignora routing key, envia para **todas** as queues ligadas à Exchange.

- **Headers**
  - Simulado de forma simplificada (sem headers reais), mas entra no fluxo visual.

Quando **nenhuma Queue** casa com a routing key:

- A mensagem **vai do Producer até a Exchange** (animação)
- E é **descartada na Exchange**, com aviso no **Log de Eventos**

---

## 🧱 Estrutura do projeto

Principais arquivos:

- `index.html` – layout principal e modais
- `styles.css` – estilo dos cards, conexões, modal, log, etc.
- `state.js` – estado global do simulador
- `Producer.js`, `Exchange.js`, `Queue.js`, `Consumer.js`, `Connection.js`  
  Modelos dos objetos de domínio
- `Canvas.js` – renderização dos elementos e conexões no sandbox
- `script.js` – lógica principal:
  - Criação de elementos
  - Conexões (Shift + clique)
  - Publicação e roteamento de mensagens
  - Entrega para consumers (round-robin)
  - Zoom, pan e drag
  - Modais de edição e exclusão
  - Log de eventos

---

## 🧪 Comportamentos importantes

- **Mensagens em Queue ao conectar Consumer**
  - Se uma Queue já tem mensagens e um Consumer é conectado, a Queue já começa a **disparar as mensagens pendentes**.

- **Distribuição entre múltiplos Consumers**
  - Uma Queue com N Consumers entrega as mensagens em **round-robin** (C1, C2, C3, C1, C2, ...).

- **Mensagens “mortas” na Exchange**
  - Se não houver nenhum bind compatível, a mensagem não entra em nenhuma Queue:
    - A animação mostra Producer → Exchange
    - O log registra que a mensagem foi **descartada na exchange**.

---

## 💡 Ideias de melhorias futuras

- Suporte visual a **DLX / Dead Letter Queues**
- Simulação de **retries** e **ack/nack**
- Exportar/importar cenários (layout + conexões + mensagens)
- Mostrar métricas simples (msgs publicadas, entregues, descartadas, por elemento)

---

## 📝 Licença

Defina aqui a licença desejada (ex.: MIT, Apache-2.0, etc.).

