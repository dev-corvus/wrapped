# Álbum de Memórias

Template estático de álbum de figurinhas para guardar marcos anuais e lembranças.

## Objetivo

Criar uma API em Python usando FastAPI para servir figurinhas e imagens, além de um frontend estático que exibe o álbum.

## Funcionalidades

- `index.html`: capa, índice, lista de anos preenchidos e páginas de lembranças.
- `style.css`: tema visual e layout responsivo do álbum.
- `app.js`: navegação com virada de páginas, teclado, índice e controle de som.
- `docs/`: cópia publicada pelo GitHub Pages.

## Login e persistência

Execute o servidor local:

```powershell
uvicorn main:app --reload
```

Abra `http://localhost:8000`, crie uma conta com email e senha de pelo menos 8 caracteres.
Usuários, sessões e mídias dos adesivos ficam armazenados no arquivo `album.db`.
O login permanece ativo permanentemente até que o usuário saia ou os dados do servidor sejam removidos.

## GitHub Pages

O backend em Python (`main.py`) não pode ser implantado diretamente no GitHub Pages, porque Pages serve apenas sites estáticos. Para usar o frontend hospedado em Pages com o backend do projeto:

- Configure o GitHub Pages para publicar a pasta `docs/`.
- Use um backend Python externo ou um serviço separado que execute `main.py`.
- A URL do frontend deve incluir `?api=` apontando para esse backend.

Exemplo:
`https://<seu-usuario>.github.io/<seu-repo>/?api=https://meu-backend.herokuapp.com`

> No projeto raiz, o frontend ainda usa `http://localhost:8000` por padrão, então localmente você pode rodar o backend e abrir `index.html` para ver tudo funcionando.

## Vercel

Se você fizer deploy no Vercel, use o frontend estático em `docs/` e passe a URL do backend como query string:

`https://<seu-projeto>.vercel.app/?api=https://meu-backend.herokuapp.com`

O backend FastAPI não roda diretamente no Vercel sem conversão para funções serverless, portanto a forma mais segura é hospedar o backend em outro serviço e apontar o frontend para ele.

## Notas

- As cores do projeto são definidas em `style.css` dentro do bloco `:root`.
- A pasta `figurinhas/` contém os arquivos de imagem usados pela API e pelo frontend.
