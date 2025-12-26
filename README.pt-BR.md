# Hacker Man - Laboratório de Aplicações Web Vulneráveis

Uma coleção de aplicações web intencionalmente vulneráveis para aprendizado e prática de testes de segurança.

## Projetos

### 01 - Botijão (vuln-gallery)
Uma aplicação de galeria de imagens com múltiplas vulnerabilidades de segurança incluindo:
- SQL Injection
- XSS (Cross-Site Scripting)
- IDOR (Insecure Direct Object Reference)
- Vulnerabilidades de upload de arquivos
- Bypass de autenticação

### 02 - Garrafada (vuln-lab)
Uma plataforma de desafios de segurança com:
- Prototype Pollution
- DOM Clobbering
- Vulnerabilidades de PostMessage
- SQL Injection
- CSRF (Cross-Site Request Forgery)
- XSS (Cross-Site Scripting)

## Requisitos

- Docker
- Docker Compose

## Início Rápido

Cada projeto tem seu próprio diretório com um arquivo `docker-compose.yml`:

```bash
# Executar vuln-gallery
cd "01 - botijão/vuln-gallery"
docker-compose up

# Executar vuln-lab
cd "02 - garrafada/vuln-lab"
docker-compose up
```

## Aviso

Estas aplicações são intencionalmente vulneráveis e devem ser usadas apenas em ambientes isolados para fins educacionais. Nunca implante estas aplicações em redes públicas ou servidores de produção.

## Licença

Apenas para uso educacional.
