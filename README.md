# Bingo da Virada — v1.0.0

Cartela digital de bingo para celular, tablet e computador. Feita com HTML5, CSS3 e JavaScript puro, usando a arte original fornecida. O projeto não precisa de instalação de dependências, compilação ou banco de dados externo.

## Como jogar

1. Clique em **NOVA CARTELA** e confirme.
2. Digite os seis algarismos do número do sorteio (por exemplo, 000123).
3. Clique em **INICIAR**. O código fica bloqueado e os 24 números únicos, de 1 a 75, são gerados aleatoriamente.
4. Toque em cada número da cartela que for anunciado no sorteio. A casa fica vermelha. Toque novamente para corrigir uma marcação feita por engano.
5. Quando os 24 números estiverem marcados, clique em **GRITAR BINGO**. A janela de comemoração abre o player oficial do YouTube configurado para reproduzir os primeiros 10 segundos do vídeo solicitado.
6. Para jogar novamente, clique em **NOVA CARTELA** e confirme a substituição. O conjunto de números da próxima cartela é diferente do anterior.

A casa central contém o logotipo e não precisa ser marcada. O sorteio e a cartela são salvos automaticamente no navegador (inclusive após recarregar a página). Após comemorar, a cartela concluída fica bloqueada, mas é possível abrir novamente a comemoração.

## Abrir no IntelliJ IDEA

1. Extraia o ZIP para uma pasta de sua preferência.
2. No IntelliJ, use **File → Open** e selecione a pasta `bingo-da-virada`.
3. Abra `index.html` e use a opção **Open in Browser** (se disponível na sua edição/configuração).

É recomendado acessar por HTTP local, sobretudo para testar o YouTube. Se tiver Python 3 instalado, abra o terminal integrado na pasta do projeto e execute:

```bash
python -m http.server 8080
```

No Windows, se o comando python não estiver disponível, tente:

```bash
py -m http.server 8080
```

Acesse http://localhost:8080/ no navegador. Para encerrar, pressione Ctrl+C no terminal. Se a porta estiver ocupada, substitua 8080 por 8081 no comando e na URL. Abrir index.html diretamente também permite jogar, mas o salvamento e o player externo podem ter restrições no protocolo file://.

## Publicar no GitHub Pages

1. Crie um repositório público chamado `bingo-da-virada` no GitHub.
2. Envie **o conteúdo interno** da pasta bingo-da-virada para a raiz do repositório, incluindo index.html, css/, js/, assets/ e .nojekyll.
3. Abra Settings → Pages.
4. Em Build and deployment, selecione Deploy from a branch.
5. Escolha a branch main e a pasta / (root), depois clique em Save.
6. Aguarde a implantação. O endereço será semelhante a:

`https://SEU-USUARIO.github.io/bingo-da-virada/`

É importante enviar os arquivos internos, não deixar index.html dentro de uma subpasta não selecionada. Todos os caminhos do site são relativos e funcionam em uma página de projeto.

## Estrutura

```text
bingo-da-virada/
├── index.html           # Interface
├── css/
│   └── style.css        # Layout adaptável
├── js/
│   ├── game.js          # Motor, regras e validação do bingo
│   └── app.js           # Eventos, interface e persistência local
├── assets/
│   └── logo.webp        # Logotipo original com transparência
├── tests/
│   ├── game.test.cjs    # Testes das regras do jogo
│   └── interface.test.cjs # Teste do controlador com DOM simulado
├── README.md
├── CHANGELOG.md
├── .gitignore
└── .nojekyll
```

## Arquitetura e limites

O GitHub Pages hospeda somente arquivos estáticos, não um servidor de aplicação. Por isso, a lógica de negócio está separada da interface e funciona inteiramente no JavaScript do navegador. O armazenamento é feito em localStorage para cada origem e perfil de navegador. Não há backend remoto, cadastro, banco de dados central, servidor de sorteio ou sincronização entre dispositivos. Os números anunciados são marcados manualmente pelo participante. Não há verificação central da autenticidade da cartela; a proteção contra alterações vale para a interface e não contra edição deliberada do armazenamento/código pelo usuário.

O número do sorteio tem exatamente seis algarismos. A faixa 1–75 é a adotada nesta versão e pode ser alterada na constante MAX do motor (mantenha MAX maior que 24).

O site usa o player oficial do YouTube (ID C4I7W2pXzHE, start=0, end=10). Não baixa nem inclui arquivo de áudio. O player solicita a reprodução automaticamente após clicar no botão; dependendo das regras do navegador, pode ser necessário tocar em Play. O trecho depende da conexão, de anúncios e de o vídeo permitir incorporação. Se a incorporação não estiver disponível, a cartela continua funcionando e o link abre o vídeo completo no YouTube.

Documentação:
- https://docs.github.com/pt/pages
- https://developers.google.com/youtube/player_parameters

## Testes

Com Node.js 18+ instalado, execute na raiz:

```bash
node --test tests/*.test.cjs
```

Os testes conferem validação do sorteio, números únicos, faixa 1–75, bloqueio, renovação da cartela, marcações, bingo e recuperação do estado.
