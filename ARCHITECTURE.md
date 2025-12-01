# Arquitetura de Microserviços para E-commerce

Este documento detalha a arquitetura de microserviços para a plataforma de e-commerce, conforme os requisitos de utilização de Python, GoLang, Docker, PostgreSQL e Redis.

## 1. Visão Geral da Arquitetura

A arquitetura será composta por um conjunto de microserviços independentes, cada um responsável por uma área de negócio específica. A comunicação entre os serviços será majoritariamente assíncrona (via mensageria, se necessário, mas para simplificar, usaremos comunicação síncrona via HTTP/gRPC para o MVP) e síncrona via uma API Gateway (não implementada explicitamente no MVP, mas o frontend se comunicará diretamente com os serviços).

## 2. Definição dos Microserviços

| Serviço | Tecnologia Principal | Responsabilidade | Banco de Dados/Cache |
| :--- | :--- | :--- | :--- |
| **Product Service** | GoLang (Gin) | Gerenciamento do catálogo de produtos, estoque e busca. | PostgreSQL |
| **Order Service** | Python (FastAPI) | Criação e gerenciamento de pedidos, status e checkout. | PostgreSQL |
| **User/Auth Service** | Python (FastAPI) | Autenticação, autorização e gerenciamento de usuários. | PostgreSQL |
| **Cart Service** | Python (FastAPI) | Gerenciamento do carrinho de compras. | Redis (para armazenamento temporário) |
| **Frontend** | React/Next.js (Mock) | Interface do usuário. | N/A |

## 3. Estrutura de Diretórios

```
ecommerce_microservices/
├── services/
│   ├── product-service/ (GoLang)
│   ├── order-service/ (Python)
│   ├── user-auth-service/ (Python)
│   └── cart-service/ (Python)
├── frontend/ (React/Next.js - Mock)
├── docker-compose.yml
├── README.md
└── ARCHITECTURE.md (Este arquivo)
```

## 4. Tecnologias e Ferramentas

*   **Linguagens:** Python (FastAPI), GoLang (Gin)
*   **Orquestração:** Docker Compose
*   **Banco de Dados:** PostgreSQL
*   **Cache/Mensageria:** Redis
*   **Frontend:** Simulação de um frontend moderno (React/Next.js)

## 5. Destaques da Implementação

*   **Cache com Redis:** O `Cart Service` utilizará o Redis para armazenar temporariamente os itens do carrinho, garantindo alta velocidade e baixa latência.
*   **Orquestração Docker:** Todos os serviços, incluindo o banco de dados e o cache, serão definidos e orquestrados via `docker-compose.yml`.
*   **Testes Automatizados:** Serão incluídos exemplos de testes unitários para os serviços.
*   **Comunicação:** Comunicação síncrona via HTTP/JSON.

Este planejamento servirá como base para a implementação nas próximas fases.
