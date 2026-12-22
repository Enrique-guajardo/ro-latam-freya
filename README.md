# Despliegue en Firebase Hosting + Cloud Firestore

1. Instala dependencias y compila el proyecto:
   ```bash
   npm install
   npm run build
   ```
2. Inicia sesión en Firebase CLI y selecciona tu proyecto:
   ```bash
   npx firebase-tools login
   npx firebase-tools use <TU_PROJECT_ID>
   ```
3. Despliega Hosting y las reglas de Firestore (`firestore.rules`):
   ```bash
   npx firebase-tools deploy --only hosting,firestore:rules
   ```
4. En la app desplegada, abre **Firebase Config**, pega las credenciales de tu Web App de Firebase y guarda; luego inicia sesión con correo/contraseña para guardar en `users/{uid}/freyaBooster` y `users/{uid}/freyaBoosterLogs`.
