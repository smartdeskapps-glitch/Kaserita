# Plan 1 — Candado para cambiar el PIN de un cajero

- **Status**: PROPUESTA — requiere tu decisión (ver "Qué decidir").
- **Severidad**: media. **Riesgo de aplicar**: medio (SQL + UI, orden de despliegue).

## Problema

`public.establecer_pin_cajero(p_cajero_id uuid, p_pin text)` es `SECURITY DEFINER` y solo comprueba que el cajero sea de **la
bodega de quien llama** (`bodega_id = mi_bodega_id()`). Como todos los cajeros comparten la sesión de Google del dueño, **cualquiera
que tenga el POS abierto puede cambiar el PIN de cualquier cajero, incluido el de administrador del dueño**, y luego usarlo
para desbloquear las pantallas de administración.

Quién la llama: `src/pos/useCajeros.js:316` (alta de un cajero con PIN) y `src/pos/useCajeros.js:463` (cambiar el PIN desde
"Cajeros y empleados"). La verificación va por `verificar_pin_cajero` (`useCajeros.js:429`).

## Advertencia honesta (léela antes de decidir)

El PIN es hoy **un candado de pantalla**, no una frontera de seguridad: al quitar los roles del servidor (commit `4bdb9b4`) la base solo distingue
negocios, no roles. Un cajero con las herramientas del navegador ya puede anular ventas o cambiar precios llamando a la API directamente, **sin tocar
ningún PIN**. Cerrar el cambio de PIN solo protege el camino "desbloquear la pantalla de administración desde el POS"; no convierte la
administración en segura de verdad. La única solución completa es volver a poner roles en el servidor, que se quitaron a propósito.

## Opciones

| Opción | Qué hace | Ventaja | Inconveniente |
|---|---|---|---|
| **A. Dejarlo como está** | Aceptar que el PIN es un candado de pantalla (el README ya lo dice) | Cero trabajo, cero riesgo | Un cajero malintencionado puede reiniciar PINs |
| **B. Pedir el PIN actual para cambiarlo** | La función exige `p_pin_actual` si el cajero ya tiene PIN | Un cajero que no conoce el PIN no puede cambiarlo; sencillo | Si el dueño olvida su PIN no puede cambiarlo solo (habría que restablecerlo a mano en SQL) |
| **C. Pedir un inicio de sesión de Google reciente** | Exigir que el token tenga un login de Google de hace < 10 min (`auth.jwt()->amr`) | Solo quien pueda completar el login de Google puede cambiar PINs | Obliga a cerrar sesión y volver a entrar para cambiar un PIN; hay que recrear la función `login_reciente` (se borró) |
| **D. Volver a roles en el servidor** | Rehacer lo que se quitó (`autorizacion_por_rol.sql`) | Cierra el problema de raíz | Es lo que se decidió quitar; mucho trabajo y riesgo |

**Recomendación**: **A** si el riesgo de un cajero malintencionado es bajo en tus tiendas; si quieres algo más, **B** (es lo más barato que añade
protección real al camino del PIN). C y D solo si más adelante decides que la administración debe ser segura de verdad.

## Si eliges la opción B — pasos

1. **Guardar la definición actual** para poder deshacer:
   ```sql
   select pg_get_functiondef('public.establecer_pin_cajero(uuid,text)'::regprocedure);
   ```
   (guárdala en un archivo `rollback_establecer_pin_cajero.sql`).
2. **Nueva función** (misma firma ampliada, parámetro opcional para no romper llamadas antiguas durante el despliegue):
   ```sql
   create or replace function public.establecer_pin_cajero(p_cajero_id uuid, p_pin text, p_pin_actual text default null)
   returns void language plpgsql security definer set search_path to 'public', 'extensions' as $$
   declare v_pin text := trim(coalesce(p_pin, '')); v_hash text;
   begin
     if char_length(v_pin) < 4 or char_length(v_pin) > 32 then raise exception 'El PIN debe tener entre 4 y 32 caracteres.'; end if;
     select pin_seguridad into v_hash from cajeros where id = p_cajero_id and bodega_id = mi_bodega_id();
     if not found then raise exception 'No se pudo actualizar el PIN.'; end if;
     if v_hash is not null and (p_pin_actual is null or crypt(p_pin_actual, v_hash) <> v_hash) then
       raise exception 'El PIN actual no es correcto.';
     end if;
     update cajeros set pin_seguridad = crypt(v_pin, gen_salt('bf')) where id = p_cajero_id and bodega_id = mi_bodega_id();
   end; $$;
   ```
   Añadir limitación de intentos reutilizando `intentos_pin_cajero` como hace `verificar_pin_cajero` (leer su cuerpo y copiar el patrón).
3. **Interfaz**: en `useCajeros.js:463` (cambiar PIN) pedir el PIN actual y pasarlo como `p_pin_actual`; el alta de un cajero nuevo (línea 316) no lo necesita.
4. **Orden de despliegue** (importante): primero la **app** (que ya envía `p_pin_actual`; con la función antigua se ignora), **después** la función en la base.
   Al revés, la app antigua dejaría de poder cambiar PINs.
5. **Pruebas**: añadir pruebas del flujo en la interfaz; en SQL, probar con un cajero con PIN y otro sin PIN.

## Boundaries

- No tocar `verificar_pin_cajero` ni la tabla de intentos salvo para reutilizar su patrón.
- No mezclar con la reintroducción de roles (opción D).
- Si no se decide ahora, **no se hace nada**: la opción A es válida.

## Verificación

- Un cajero que no conoce el PIN actual **no** puede cambiarlo; el que lo conoce, sí.
- Un cajero sin PIN puede recibir su primer PIN sin `p_pin_actual`.
- `npm run lint`, `npm test`, `npm run build`, `node scripts/humo-pos.cjs` siguen en verde.
- **Deshacer**: ejecutar el SQL guardado en el paso 1 y revertir el commit de la app.
