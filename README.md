# Microserviços de E-commerce

Este projeto demonstra uma **Arquitetura de Microserviços escalável** para uma plataforma de e-commerce, implementada com uma combinação de tecnologias modernas, incluindo **Python**, **GoLang** e **Docker Compose**.

## 🚀 Tecnologias Utilizadas

| Categoria | Tecnologia | Uso |
| :--- | :--- | :--- |
| **Linguagens** | Python (FastAPI), GoLang (Gin) | Desenvolvimento dos microserviços backend. |
| **Orquestração** | Docker Compose | Definição e execução de todos os serviços, infraestrutura e frontend. |
| **Banco de Dados** | PostgreSQL | Persistência de dados transacionais (Produtos, Pedidos, Usuários). |
| **Cache** | Redis | Cache de alta velocidade para o serviço de Carrinho. |
| **Frontend** | HTML/CSS/JavaScript (Mock) | Interface de usuário para interação com os microserviços. |

## 🏗️ Arquitetura de Microserviços

A solução é dividida nos seguintes microserviços, cada um com responsabilidade única:

| Serviço | Tecnologia | Porta | Responsabilidade |
| :--- | :--- | :--- | :--- |
| **Product Service** | GoLang (Gin) | 8080 | Gerenciamento do catálogo de produtos. |
| **Order Service** | Python (FastAPI) | 8001 | Criação e gerenciamento de pedidos. |
| **User/Auth Service** | Python (FastAPI) | 8002 | Autenticação e gerenciamento de usuários. |
| **Cart Service** | Python (FastAPI) | 8003 | Gerenciamento do carrinho de compras (usa Redis). |
| **Frontend** | Nginx | 3000 | Interface de usuário. |

## ✨ Destaques da Implementação

*   **Arquitetura de Microserviços:** Separação clara de responsabilidades entre os serviços.
*   **Cache com Redis:** O `Cart Service` utiliza o Redis para armazenar o estado do carrinho, garantindo performance.
*   **Orquestração Docker:** Facilidade de deploy e gerenciamento de toda a stack com um único comando.
*   **Testes Automatizados:** Inclusão de exemplos de testes unitários para os serviços em Python e GoLang.

## ⚙️ Como Executar o Projeto

### Pré-requisitos

Você precisa ter o **Docker** e o **Docker Compose** instalados em sua máquina.

### 1. Clonar o Repositório (Simulação)

```bash
# Navegue até o diretório raiz do projeto
cd ecommerce_microservices
```

### 2. Subir a Aplicação

Execute o comando `docker-compose up` para construir as imagens e iniciar todos os contêineres (serviços, banco de dados e cache):

```bash
docker-compose up --build -d
```

### 3. Acessar a Aplicação

Após todos os serviços estarem saudáveis (pode levar alguns segundos), o frontend estará acessível em:

[http://localhost:3000](http://localhost:3000)

### 4. Testar os Endpoints (Exemplos)

Você pode testar os endpoints diretamente:

*   **Product Service (GoLang):** [http://localhost:8080/products](http://localhost:8080/products)
*   **Order Service (Python):** [http://localhost:8001/orders](http://localhost:8001/orders)
*   **User/Auth Service (Python):** [http://localhost:8002/users](http://localhost:8002/users)
*   **Cart Service (Python/Redis):** [http://localhost:8003/carts/user123](http://localhost:8003/carts/user123)

### 5. Executar Testes

Você pode executar os testes dentro dos contêineres (após a inicialização):

**Order Service (Python):**
```bash
docker exec order_service pytest
```

**Product Service (GoLang):**
```bash
docker exec product_service go test ./...
```

### 6. Derrubar a Aplicação

Para parar e remover todos os contêineres, redes e volumes (exceto `postgres_data`):

```bash
docker-compose down
```

## 📂 Estrutura do Projeto

```
ecommerce_microservices/
├── services/
│   ├── product-service/ (GoLang)
│   ├── order-service/ (Python)
│   ├── user-auth-service/ (Python)
│   └── cart-service/ (Python)
├── frontend/ (HTML/CSS/JS - Mock)
├── docker-compose.yml
├── ARCHITECTURE.md
└── README.md (Este arquivo)
```

---
*Desenvolvido por **Jcvm.site**.*
