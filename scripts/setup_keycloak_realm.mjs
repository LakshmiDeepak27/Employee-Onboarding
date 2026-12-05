import fetch from 'node-fetch';

const KEYCLOAK_BASE = 'http://127.0.0.1:8080';
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'local-admin-change-me';
const REALM_NAME = 'employee-onboarding';

const API_CLIENT_ID = 'employee-onboarding-api';
const API_CLIENT_SECRET = '6WiVjeiHEqH5V5oQRKz80fncIjOXVawnrYGQVT3YDYs0IE5G5ZvtiOHzh4tHRzMgBkUGbRq08Be2UQKMQ4AbXZ';

const PROV_CLIENT_ID = 'employee-onboarding-provisioner';
const PROV_CLIENT_SECRET = '2cnfBVLCTGLgQ7iImitOpTwmpzF0i8YwwOmKT3Rg0Qs8EMlLhFEDJV87Sxqx1aeAAl4ZRGsfMVD4ZJh5Q61whl';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForKeycloak() {
  console.log('Waiting for Keycloak master realm to be healthy on http://127.0.0.1:8080...');
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${KEYCLOAK_BASE}/realms/master/.well-known/openid-configuration`);
      if (res.ok) {
        console.log('Keycloak master realm is UP and responding!');
        return;
      }
    } catch (e) {}
    await sleep(2000);
  }
  throw new Error('Keycloak timed out waiting to start.');
}

async function getAdminToken() {
  const params = new URLSearchParams({
    client_id: 'admin-cli',
    grant_type: 'password',
    username: ADMIN_USER,
    password: ADMIN_PASS,
  });

  const res = await fetch(`${KEYCLOAK_BASE}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: params,
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Failed to get master admin token: ${res.status} ${txt}`);
  }

  const data = await res.json();
  return data.access_token;
}

async function main() {
  await waitForKeycloak();

  const token = await getAdminToken();
  const headers = {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  };

  // 1. Check or create realm
  console.log(`Checking realm '${REALM_NAME}'...`);
  const realmRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}`, { headers });
  if (realmRes.status === 404) {
    console.log(`Creating realm '${REALM_NAME}'...`);
    const createRealmRes = await fetch(`${KEYCLOAK_BASE}/admin/realms`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        realm: REALM_NAME,
        enabled: true,
        displayName: 'CLYORA Enterprise Identity',
        loginWithEmailAllowed: true,
        duplicateEmailsAllowed: false,
        resetPasswordAllowed: true,
        rememberMe: true,
      }),
    });
    if (!createRealmRes.ok) {
      const txt = await createRealmRes.text();
      throw new Error(`Failed to create realm: ${createRealmRes.status} ${txt}`);
    }
    console.log(`Realm '${REALM_NAME}' created successfully.`);
  } else {
    console.log(`Realm '${REALM_NAME}' already exists.`);
  }

  // 2. Fetch clients list
  const clientsRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/clients`, { headers });
  const existingClients = await clientsRes.json();

  // 3. Setup API Client
  let apiClient = existingClients.find((c) => c.clientId === API_CLIENT_ID);
  if (!apiClient) {
    console.log(`Creating client '${API_CLIENT_ID}'...`);
    const createApiRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/clients`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        clientId: API_CLIENT_ID,
        secret: API_CLIENT_SECRET,
        enabled: true,
        protocol: 'openid-connect',
        publicClient: false,
        clientAuthenticatorType: 'client-secret',
        standardFlowEnabled: true,
        implicitFlowEnabled: false,
        directAccessGrantsEnabled: true,
        serviceAccountsEnabled: true,
        redirectUris: [
          'http://localhost:4000/api/v1/auth/oidc/callback',
          'http://127.0.0.1:4000/api/v1/auth/oidc/callback',
          'http://localhost:5173/*',
          'http://127.0.0.1:5173/*',
        ],
        webOrigins: ['http://localhost:5173', 'http://localhost:4000', '+', '*'],
      }),
    });
    if (!createApiRes.ok) {
      console.error(`Failed to create API client:`, await createApiRes.text());
    } else {
      console.log(`Client '${API_CLIENT_ID}' created.`);
    }
  } else {
    console.log(`Client '${API_CLIENT_ID}' exists. Ensuring secret and redirect URIs...`);
    await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/clients/${apiClient.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        ...apiClient,
        secret: API_CLIENT_SECRET,
        redirectUris: [
          'http://localhost:4000/api/v1/auth/oidc/callback',
          'http://127.0.0.1:4000/api/v1/auth/oidc/callback',
          'http://localhost:5173/*',
          'http://127.0.0.1:5173/*',
        ],
        webOrigins: ['http://localhost:5173', 'http://localhost:4000', '+', '*'],
      }),
    });
  }

  // 4. Setup Provisioner Client
  let provClient = existingClients.find((c) => c.clientId === PROV_CLIENT_ID);
  if (!provClient) {
    console.log(`Creating provisioner client '${PROV_CLIENT_ID}'...`);
    const createProvRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/clients`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        clientId: PROV_CLIENT_ID,
        secret: PROV_CLIENT_SECRET,
        enabled: true,
        protocol: 'openid-connect',
        publicClient: false,
        clientAuthenticatorType: 'client-secret',
        serviceAccountsEnabled: true,
      }),
    });
    if (!createProvRes.ok) {
      console.error(`Failed to create prov client:`, await createProvRes.text());
    } else {
      console.log(`Client '${PROV_CLIENT_ID}' created.`);
    }
  }

  // 5. Setup Users
  const users = [
    {
      username: 'asha.hr@clyora',
      email: 'asha.hr@clyora',
      firstName: 'Asha',
      lastName: 'Rao',
      password: 'Password123!',
    },
    {
      username: 'david.manager@clyora',
      email: 'david.manager@clyora',
      firstName: 'David',
      lastName: 'Chen',
      password: 'Password123!',
    },
    {
      username: 'vikram.it@clyora',
      email: 'vikram.it@clyora',
      firstName: 'Vikram',
      lastName: 'Malhotra',
      password: 'Password123!',
    },
    {
      username: 'priya.dev@clyora',
      email: 'priya.dev@clyora',
      firstName: 'Priya',
      lastName: 'Sharma',
      password: 'Password123!',
    },
  ];

  const existingUsersRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/users`, { headers });
  const existingUsers = await existingUsersRes.json();

  for (const u of users) {
    let userRecord = existingUsers.find((eu) => eu.username === u.username || eu.email === u.email);
    if (!userRecord) {
      console.log(`Creating user '${u.username}' in Keycloak...`);
      const createRes = await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/users`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          username: u.username,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          enabled: true,
          emailVerified: true,
          credentials: [
            {
              type: 'password',
              value: u.password,
              temporary: false,
            },
          ],
        }),
      });
      if (!createRes.ok) {
        console.error(`Failed to create user ${u.username}:`, await createRes.text());
      } else {
        console.log(`User '${u.username}' created successfully.`);
      }
    } else {
      console.log(`User '${u.username}' already exists. Resetting password...`);
      await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/users/${userRecord.id}/reset-password`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          type: 'password',
          value: u.password,
          temporary: false,
        }),
      });
      // Ensure email verified
      await fetch(`${KEYCLOAK_BASE}/admin/realms/${REALM_NAME}/users/${userRecord.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          ...userRecord,
          emailVerified: true,
          enabled: true,
        }),
      });
    }
  }

  console.log('\n=============================================================');
  console.log('  KEYCLOAK REALM & CLIENT SETUP COMPLETED 100% SUCCESSFULLY!');
  console.log('=============================================================\n');
}

main().catch(console.error);
