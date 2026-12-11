# Cómo crear el conector Microsoft To Do en otra cuenta (otro correo y otra cuenta de Claude)

Guía para replicar el conector personalizado **Microsoft To Do** que hoy usa Sistemas@cromamedical.com, pero con **otro correo de Microsoft** y **otra cuenta de Claude**.

| Dato | Valor actual |
|---|---|
| Tipo | Conector personalizado (MCP remoto) |
| Servidor | `cromamedical-todo-mcp.azurewebsites.net` (Azure App Service) |
| Herramientas | Buscar Tareas, Listar Listas, Listar Tareas, Tareas Pendientes, Crear Tarea, Crear Lista, Actualizar Tarea, Completar Tarea, Eliminar Tarea |

---

## 0. Antes de empezar: elige el escenario

| Escenario | Qué haces | Pasos |
|---|---|---|
| **A.** El otro correo es de la **misma empresa** (@cromamedical.com o @grupoempresarial.co, en el mismo Microsoft 365) | Reusar el mismo servidor de Azure | 1, 2, 4, 5 |
| **B.** El otro correo es de **otra empresa** o es **personal** (Outlook/Hotmail) | Reusar el servidor, pero ajustar el registro de la aplicación en Entra ID | 1, 2, **3**, 4, 5 |
| **C.** Se quiere un servidor **independiente** (otra empresa, sin depender de Croma) | Desplegar una copia del servidor | 6 y luego 1 a 5 |

> ⚠️ **Importante (escenarios A y B):** antes de conectar a un segundo usuario, confirma con quien desarrolló el servidor que **guarda los tokens por usuario**. Si guarda uno solo para todos, el segundo usuario reemplazaría la conexión del primero: Sistemas vería las tareas del otro correo, o se desconectaría.

---

## 1. Obtener la URL exacta del conector

1. En la cuenta de Claude **actual** (Sistemas), entra a **https://claude.ai/customize/connectors**.
2. Abre **Microsoft To Do**, luego la pestaña **Resumen** o el menú **⋯ → Editar**.
3. Copia la **URL del servidor** completa, incluida la ruta final. Suele terminar en `/mcp` o `/sse`, por ejemplo:
   `https://cromamedical-todo-mcp.azurewebsites.net/mcp`
4. Si en **Configuración avanzada** hay un **OAuth Client ID** o un **Client Secret**, anótalos también. Son datos sensibles: compártelos solo por un canal seguro, nunca por correo abierto ni por chat.

## 2. Verificar el plan de la cuenta de Claude nueva

- Los **conectores personalizados** requieren un plan **Pro, Max, Team o Enterprise**.
- En planes **Team o Enterprise**, solo un **Propietario/Administrador** de la organización de Claude puede agregar conectores personalizados. Después, cada usuario se conecta con su propia cuenta.

## 3. (Solo escenario B) Permitir otras cuentas en Entra ID

Lo hace un administrador de Microsoft 365 de Croma, en **https://entra.microsoft.com**:

1. **Identidad → Aplicaciones → Registros de aplicaciones** → abre la aplicación que usa el conector. Su nombre aparece en el App Service, o búscala por el Client ID del paso 1.
2. **Autenticación → Tipos de cuenta compatibles**:
   - Para otra empresa: *"Cuentas en cualquier directorio organizativo (multiinquilino)"*.
   - Si además es un correo personal: *"…y cuentas personales de Microsoft"*.
3. Revisa que en **URI de redirección** (plataforma Web) esté la del servidor. Si el servidor delega el OAuth directo a Claude, agrega también:
   `https://claude.ai/api/mcp/auth_callback`
4. **Permisos de API** (Microsoft Graph, delegados): `Tasks.ReadWrite`, `User.Read`, `offline_access`.
   - `offline_access` evita que el conector se desconecte cada hora.
5. En la empresa del otro correo, su administrador puede tener que **aprobar la aplicación** la primera vez que alguien inicie sesión (consentimiento de administrador).

## 4. Agregar el conector en la cuenta de Claude nueva

1. Inicia sesión en **claude.ai** con la **cuenta de Claude nueva**.
2. Ve a **https://claude.ai/customize/connectors** → **Agregar conector** → **Agregar conector personalizado**.
3. Completa:
   - **Nombre:** `Microsoft To Do`
   - **URL del servidor remoto MCP:** la del paso 1.
   - **Configuración avanzada** (solo si el conector original los tenía): OAuth Client ID y Client Secret.
4. Haz clic en **Agregar** y luego en **Conectar**.
5. Se abre el inicio de sesión de Microsoft. Entra con el **correo nuevo**.
   - ⚠️ Si el navegador ofrece otra cuenta ya abierta (por ejemplo, Sistemas), elige **"Usar otra cuenta"**.
6. Acepta los permisos. Revisa que aparezca *"Mantener el acceso a los datos…"*: ese es el permiso `offline_access`.

## 5. Configurar permisos y probar

1. En el conector, pestaña **Permisos**, se recomienda:

   | Herramientas | Permiso sugerido |
   |---|---|
   | Buscar Tareas, Listar Listas, Listar Tareas, Tareas Pendientes (solo lectura) | Permitir siempre |
   | Crear Tarea, Crear Lista, Actualizar Tarea, Completar Tarea | Requiere aprobación |
   | Eliminar Tarea | Requiere aprobación |

2. Activa el conector en el chat o abre una **sesión nueva** de Claude Code. Los conectores se cargan al iniciar la sesión.
3. Prueba con: *"Muéstrame mis tareas pendientes de To Do"*.
4. Comprueba que las tareas que aparecen sean las del **correo nuevo** y no las de Sistemas.

## 6. (Solo escenario C) Desplegar un servidor independiente

Esta parte la hace quien mantiene el código del servidor `cromamedical-todo-mcp`:

1. **Registro de aplicación nuevo en Entra ID** (en el Microsoft 365 de la otra empresa):
   - Tipo de cuenta según el caso (paso 3).
   - URI de redirección hacia el nuevo servidor.
   - Permisos `Tasks.ReadWrite`, `User.Read`, `offline_access`.
   - Crea un **secreto de cliente** y anota su **fecha de vencimiento**.
2. **App Service nuevo en Azure:**
   - Plan **Basic B1 o superior**.
   - **Siempre activado (Always On) = Activado**, para que no se duerma ni pierda sesiones.
   - Despliega una copia del código.
   - En **Variables de entorno**, configura el Client ID, el Client Secret, el Tenant ID y la URL pública del nuevo App Service.
3. **Persistencia de tokens:** el servidor debe guardar los tokens en un almacenamiento persistente (Azure Table Storage, Key Vault, Redis o un archivo en `/home`), no en memoria.
4. Usa la URL del nuevo servidor en el paso 4.

---

## Lista de verificación

- [ ] URL completa del servidor copiada (paso 1)
- [ ] Plan de Claude con conectores personalizados (paso 2)
- [ ] Confirmado que el servidor maneja tokens por usuario
- [ ] (B) Aplicación de Entra ID multiinquilino y con `offline_access` (paso 3)
- [ ] Conector agregado y conectado con el **correo nuevo** (paso 4)
- [ ] Permisos configurados (paso 5)
- [ ] Prueba en sesión nueva con las tareas correctas (paso 5)
- [ ] Fecha de vencimiento del secreto de cliente anotada en el calendario

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| "Se necesita aprobación del administrador" | La empresa del correo nuevo no aprobó la app | Su administrador global la aprueba en Entra ID |
| "AADSTS50020: usuario de otro inquilino" | La app es de un solo inquilino | Paso 3: cambiarla a multiinquilino |
| Aparecen las tareas de Sistemas en la cuenta nueva | El servidor guarda un solo token para todos | El desarrollador debe separar los tokens por usuario, o usar el escenario C |
| Se desconecta cada hora | Falta `offline_access` o el servidor no renueva el token | Paso 3.4 y revisión del código del servidor |
| Se desconecta tras horas sin uso | App Service sin "Always On" o tokens guardados en memoria | Paso 6.2 y 6.3 |
| Todo deja de funcionar de golpe para todos | Venció el secreto de cliente | Entra ID → Certificados y secretos → crear uno nuevo y actualizarlo en el App Service |
