# Cómo volver a vincular Microsoft To Do a Claude

**Cuenta:** Sistemas@cromamedical.com
**Estado actual:** el conector "Microsoft To Do" está configurado, pero perdió la autorización (pide iniciar sesión de nuevo). Mientras no se reautorice, Claude no puede leer, crear ni cerrar tareas.

---

## 1. Abrir la configuración de conectores

1. Entra a **https://claude.ai/customize/connectors** con tu cuenta de Claude.
2. Busca el conector **Microsoft To Do** en la lista.

## 2. Reautorizar la cuenta

1. Si aparece como **"Desconectado"** o **"Requiere autenticación"**, haz clic en **Conectar** o **Reconectar**.
   - Si no aparece, usa **Agregar conector** y busca "Microsoft To Do".
2. Se abre la ventana de inicio de sesión de Microsoft. Ingresa con **Sistemas@cromamedical.com**.
   - ⚠️ Si el navegador te propone otra cuenta (personal o de Gerencia), elige **"Usar otra cuenta"** y escribe la de Sistemas. Las tareas quedan en la cuenta con la que inicies sesión.
3. Acepta los permisos que pide (leer y escribir tareas).
4. Si Microsoft muestra **"Se necesita aprobación del administrador"**:
   - Un administrador global de Microsoft 365 del tenant (cromamedical.com) debe aprobar la aplicación.
   - Puede hacerlo en **Microsoft Entra ID → Aplicaciones empresariales → Solicitudes de consentimiento del administrador**.

## 3. Confirmar que quedó conectado

- En la misma página de conectores, Microsoft To Do debe aparecer como **Conectado**.
- Verifica que el interruptor del conector esté **activado** para Claude Code.

## 4. Abrir una sesión nueva

Los conectores se cargan **al iniciar la sesión**. Después de reautorizar:

1. Cierra esta sesión o déjala así.
2. Abre una **sesión nueva** en Claude Code (claude.ai/code).
3. Pídele a Claude: *"Lista mis tareas pendientes de To Do"* para comprobar que funciona.

---

## Pendiente de cerrar en To Do apenas quede conectado

- [ ] Tarea 5: Financiera, documentos de empresas para Positiva (**hecha**)
- [ ] Tarea 6: Automatización de revisión de correos sin leer (**hecha**)
- [ ] Mover las tareas de Tesorería a Financiera/Tesorería (traspaso en borrador)
- [ ] Actualizar fechas: Dashboard Power BI y Hojas de vida de equipos de baja
- [ ] Agregar las tareas nuevas del 11/12: firmas SG-SST, plan de mejoramiento SG-SST, migración de MFA por SMS/voz antes del 01/02/2027, cotización de tabletas

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| El conector se desconecta cada pocos días | La política de sesión de Microsoft 365 puede estar expirando el token. Revisa en Entra ID las directivas de acceso condicional o la frecuencia de inicio de sesión. |
| "Necesita aprobación del administrador" | Lo debe aprobar un administrador global del tenant (paso 2.4). |
| Conecta, pero Claude no ve las tareas | Abre una sesión nueva (paso 4). Confirma también que iniciaste sesión con la cuenta de Sistemas y no con otra. |
| No aparece Microsoft To Do en la lista | Puede ser un conector personalizado. Pide a quien lo configuró la URL del servidor y agrégalo con **Agregar conector personalizado**. |
