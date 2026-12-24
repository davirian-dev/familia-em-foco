# 🌟 Família em Foco • Gestão, Estudos & Crescimento Familiar

<div align="center">

[![Status do Projeto](https://img.shields.io/badge/Status-Em_Produção-brightgreen?style=for-the-badge)](https://davirian-dev.github.io/familia-em-foco/)
[![PWA Ready](https://img.shields.io/badge/PWA-Instalável_Offline-purple?style=for-the-badge)](https://davirian-dev.github.io/familia-em-foco/)
[![Estudante ADS](https://img.shields.io/badge/Desenvolvedor-Estudante_de_ADS-blue?style=for-the-badge)](https://linktr.ee/daviriann)
[![Licença](https://img.shields.io/badge/Licença-MIT-yellow?style=for-the-badge)](LICENSE)
[![Download APK](https://img.shields.io/badge/Download_App-Android_APK_(v1.0.0)-success?style=for-the-badge&logo=android)](https://github.com/davirian-dev/familia-em-foco/releases/download/v1.0.0/familia-em-foco.apk)

<br />

### 🚀 **[Acessar Aplicativo Online no GitHub Pages](https://davirian-dev.github.io/familia-em-foco/)** 🚀

*O ecossistema definitivo de crescimento familiar: acompanhe a faculdade dos pais, o estudo escolar das crianças, finanças com metas de amortização e biometria saudável.*

</div>

---

## 👨‍💻 Sobre o Desenvolvedor & Contexto Acadêmico

Olá! Me chamo **Davi Rian**, sou estudante universitário do curso de **Análise e Desenvolvimento de Sistemas (ADS)**. 

Este projeto representa um dos meus primeiros grandes sistemas completos desenvolvidos na graduação. A ideia nasceu de uma necessidade real: **como conciliar a rotina puxada da faculdade de tecnologia, a educação escolar dos filhos, finanças domésticas e saúde familiar em um único lugar ágil, intuitivo e acessível em qualquer dispositivo**.

O desenvolvimento deste software colocou em prática pilares fundamentais da formação em ADS:
* **Engenharia de Requisitos & UX**: Design centrado no usuário familiar, com alternância de perfis e hierarquia visual sem poluição.
* **Arquitetura Front-end & Estado**: Gerenciamento de estado reativo, persistência local (*LocalStorage*) e separação de módulos.
* **Segurança e Controle de Acesso**: Bloqueio de áreas sensíveis (como perfil de administrador e finanças) com PIN de segurança de 4 dígitos.
* **PWA & Responsividade**: Suporte completo a Progressive Web App com *Service Workers*, garantindo instalação nativa no Android e uso offline.

---

## 📱 Demonstração & Acesso Rápido

Você pode acessar e testar o aplicativo diretamente pelo navegador ou instalá-lo no seu celular:

🔗 **Link Oficial**: [https://davirian-dev.github.io/familia-em-foco/](https://davirian-dev.github.io/familia-em-foco/)

> 💡 **Dica de Instalação no Celular**: Ao abrir no Google Chrome (Android) ou Safari (iOS), toque em **"Adicionar à Tela de Início"** ou **"Instalar Aplicativo"**. O app funciona em tela cheia com ícone próprio e suporte offline!

---


---

## 📲 Como Usar em Tela Cheia no Celular (Sem Barra de Navegador)

Para que o aplicativo funcione **100% em tela cheia** (sem barra de URL do navegador no topo, exatamente como um app nativo do celular):

### 🌟 Opção 1: Instalação Instantânea em Tela Cheia (Recomendada)
1. Acesse o link oficial no Chrome do celular: **[davirian-dev.github.io/familia-em-foco/](https://davirian-dev.github.io/familia-em-foco/)**
2. Toque no botão azul **"Instalar"** que aparece no topo da tela (ou toque nos **3 pontinhos ⋮** do Chrome e selecione **"Instalar aplicativo"** ou **"Adicionar à tela inicial"**).
3. Pronto! O ícone oficial será adicionado à sua tela de início. Ao abri-lo por esse ícone, ele abrirá **100% em Tela Cheia**, sem nenhuma barra de navegação ou URL!

### 📦 Opção 2: Instalador Direto APK (.APK para Android)
* 👉 **[Clique aqui para Baixar o APK (v1.0.0)](https://github.com/davirian-dev/familia-em-foco/releases/download/v1.0.0/familia-em-foco.apk)**
* Com a validação oficial do Digital Asset Links configurada no domínio raiz (`davirian-dev.github.io/.well-known/assetlinks.json`), o aplicativo é verificado pelo Android e abre em modo integrado de aplicativo.

## ✨ Principais Funcionalidades

### 🎓 1. Centro de Estudos & Evolução Acadêmica
* Painel de matérias da **Faculdade (Pais)** e assuntos do **Colégio (Filhos)**.
* Registro de notas, frequência, cronograma de provas e matérias em curso.
* Monitoramento de estímulos pedagógicos e desenvolvimento infantil.

### ⚖️ 2. Biometria & Saúde Familiar (Cálculo de IMC)
* Monitoramento de altura, peso e histórico de crescimento.
* **Cálculo automático de IMC** com classificação inteligente para adultos e faixas de desenvolvimento para crianças.
* Registro de consultas médicas e compromissos de saúde.

### 🔒 3. Controle de Acesso & PIN de Administrador (Novo!)
* Proteção por **PIN de 4 dígitos criado no aparelho** (sem PIN padrão) para o perfil dos Pais e área financeira. O PIN fica guardado só como hash (PBKDF2) neste aparelho.
* As crianças podem utilizar o aplicativo para ver suas missões e estudos sem risco de alterar dados sensíveis dos adultos.
* Opção de trancar instantaneamente antes de emprestar o celular.

### 📈 4. Gráficos Interativos de Evolução & Progresso
* Gráficos vetoriais dinâmicos em SVG de alta performance.
* Acompanhamento de curva financeira, consistência de hábitos diários e evolução física/fitness.

### ☀️ 5. Rotina do Dia com Checkboxes Táteis
* Cards interativos no topo do painel principal para marcar hábitos e tarefas com apenas 1 clique.
* Medidor visual de **Harmonia Familiar** (gamificação da rotina diária).

### 🛡️ 6. Rastreador de Hábitos & Sequências ("X Dias Sem...")
* Contadores de vitória pessoal (ex: dias sem fumar, sem gastos por impulso, rotina alimentar saudável).
* Cálculo em tempo real do dinheiro economizado com a superação do hábito.

### 🪙 7. Gamificação & Missões das Crianças
* Atribuição de tarefas com recompensa em moedas virtuais.
* **Loja de Recompensas**: as crianças podem trocar seus pontos por passeios, tempo de videogame ou livros.

---

## 🛠️ Tecnologias Utilizadas

| Tecnologia | Finalidade |
| :--- | :--- |
| **HTML5 Semântico** | Estruturação moderna e acessível da aplicação |
| **Tailwind CSS** | Design responsivo, moderno e compatível com Dark/Light Mode |
| **JavaScript (ES6+)** | Lógica de negócios, manipulação de DOM, cálculos de IMC e persistência |
| **PWA & Service Worker** | Instalação nativa em smartphones e cache offline |
| **SVG Vetorial** | Renderização de gráficos fluidos e responsivos sem bibliotecas pesadas |
| **GitHub Pages** | Hospedagem contínua e distribuição global via CDN |

---

## 💻 Como Rodar o Projeto Localmente

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/davirian-dev/familia-em-foco.git
   ```

2. **Acesse a pasta do projeto:**
   ```bash
   cd familia-em-foco
   ```

3. **Abra diretamente no seu navegador:**
   * Basta dar dois cliques no arquivo `index.html` ou executar um servidor local rápido:
   ```bash
   # Utilizando Python 3:
   python3 -m http.server 8080
   ```
   * Depois acesse: `http://localhost:8080`

---

## 📬 Contato & Conecte-se Comigo

* **Estudante**: Davi Rian (Graduando em ADS)
* **Hub de Contatos & Redes**: [linktr.ee/daviriann](https://linktr.ee/daviriann)
* **Repositório**: [github.com/davirian-dev/familia-em-foco](https://github.com/davirian-dev/familia-em-foco)

---

<div align="center">
  <sub>Desenvolvido com dedicação por <b>Davi Rian</b> • 2026 • Família em Foco</sub>
</div>
