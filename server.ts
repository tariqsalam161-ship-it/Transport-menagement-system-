import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { spawn, execFileSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const CPP_BINARY = path.resolve(__dirname, 'backend', 'tms_engine');
const DATA_DIR = path.resolve(__dirname, 'data');
const FRONTEND_CLASSIC_DIR = path.resolve(__dirname, 'frontend');
const SESSION_COOKIE_NAME = 'tms_session';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function ensureCppBinary(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  let needsBuild = !fs.existsSync(CPP_BINARY);
  if (!needsBuild) {
    try {
      fs.accessSync(CPP_BINARY, fs.constants.X_OK);
    } catch {
      try {
        fs.chmodSync(CPP_BINARY, 0o755);
        fs.accessSync(CPP_BINARY, fs.constants.X_OK);
      } catch {
        needsBuild = true;
      }
    }
  }
  if (needsBuild) {
    const sources = [
      'backend/main.cpp',
      'backend/Vehicle.cpp',
      'backend/Driver.cpp',
      'backend/Trip.cpp',
      'backend/Maintenance.cpp',
      'backend/Challan.cpp',
      'backend/Admin.cpp',
      'backend/TransportManagementSystem.cpp',
    ].map((f) => path.resolve(__dirname, f));

    execFileSync(
      'g++',
      ['-std=c++17', '-O2', '-Wall', '-Wextra', '-I' + path.resolve(__dirname, 'backend'), ...sources, '-o', CPP_BINARY],
      { stdio: 'inherit' }
    );
    fs.chmodSync(CPP_BINARY, 0o755);
  }
}

// Mutex queue to serialize writes/reads against data/*.txt via the C++ OOP process
let cppQueue: Promise<unknown> = Promise.resolve();

function callCppBackend(action: string, payload: Record<string, unknown> = {}): Promise<{ ok: boolean; data?: any; error?: string }> {
  const run = () =>
    new Promise<{ ok: boolean; data?: any; error?: string }>((resolve, reject) => {
      ensureCppBinary();
      const child = spawn(CPP_BINARY, ['--api', '--data-dir', DATA_DIR], {
        cwd: __dirname,
        shell: false,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (chunk: Buffer) => {
        stdout += chunk.toString('utf8');
      });
      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString('utf8');
      });
      child.on('error', (err: Error) => {
        reject(err);
      });
      child.on('close', (code: number | null) => {
        if (code !== 0 && !stdout.trim()) {
          reject(new Error(stderr.trim() || `C++ backend exited with code ${code}`));
          return;
        }
        try {
          const parsed = JSON.parse(stdout.trim());
          resolve(parsed);
        } catch {
          reject(new Error(`Invalid response from C++ backend: ${stdout || stderr}`));
        }
      });

      child.stdin.write(JSON.stringify({ action, payload }));
      child.stdin.end();
    });

  const resultPromise = cppQueue.then(run, run);
  cppQueue = resultPromise.catch(() => undefined);
  return resultPromise;
}

function signSessionToken(username: string, ttlMs: number): string {
  const payloadObj = { username, exp: Date.now() + ttlMs };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifySessionToken(token: string): { username: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.username !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

function buildCookieHeader(value: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

function validateCsrfForCookieAuth(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const session = verifySessionToken(token);
    if (session) {
      (req as any).adminUser = session.username;
      next();
      return;
    }
  }

  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    const session = verifySessionToken(cookieToken);
    if (session && validateCsrfForCookieAuth(req)) {
      (req as any).adminUser = session.username;
      next();
      return;
    }
  }

  res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
}

function toStringField(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parsePositiveInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parsePositiveFloat(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseNonNegativeFloat(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function startServer() {
  ensureCppBinary();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Auth routes
  app.post('/api/login', async (req: Request, res: Response) => {
    try {
      const username = toStringField(req.body?.username);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const rememberMe = Boolean(req.body?.rememberMe);

      if (!username || !password) {
        res.status(400).json({ ok: false, error: 'Username and password are required.' });
        return;
      }

      const result = await callCppBackend('login', { username, password });
      if (!result.ok) {
        res.status(401).json(result);
        return;
      }

      const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
      const token = signSessionToken(username, ttlMs);
      if (rememberMe) {
        res.setHeader('Set-Cookie', buildCookieHeader(token, Math.floor(ttlMs / 1000)));
      }

      res.json({ ok: true, data: { token, admin: result.data.admin } });
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Login error.' });
    }
  });

  app.get('/api/session', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('get_admin');
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Session check failed.' });
    }
  });

  app.post('/api/logout', (_req: Request, res: Response) => {
    res.setHeader('Set-Cookie', buildCookieHeader('', 0));
    res.json({ ok: true });
  });

  // Dashboard
  app.get('/api/dashboard', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('get_dashboard');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to load dashboard.' });
    }
  });

  // Vehicles CRUD
  app.get('/api/vehicles', requireAuth, async (req: Request, res: Response) => {
    try {
      const search = toStringField(req.query.search);
      const type = toStringField(req.query.type) || 'All';
      const status = toStringField(req.query.status) || 'All';
      const result = await callCppBackend('list_vehicles', { search, type, status });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to list vehicles.' });
    }
  });

  app.post('/api/vehicles', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const year = parsePositiveInt(body.manufacturingYear);
      const cap = parsePositiveInt(body.seatingCapacity);
      if (!toStringField(body.vehicleName) || !toStringField(body.vehicleModel) || !toStringField(body.registrationNumber) || !year || !cap) {
        res.status(400).json({ ok: false, error: 'Please complete all required vehicle fields with valid values.' });
        return;
      }
      const result = await callCppBackend('add_vehicle', {
        vehicleType: toStringField(body.vehicleType) || 'Car',
        vehicleName: toStringField(body.vehicleName),
        vehicleModel: toStringField(body.vehicleModel),
        registrationNumber: toStringField(body.registrationNumber).toUpperCase(),
        color: toStringField(body.color) || 'White',
        manufacturingYear: String(year),
        fuelType: toStringField(body.fuelType) || 'Diesel',
        seatingCapacity: String(cap),
        driverName: toStringField(body.driverName) || 'Unassigned',
        status: toStringField(body.status) || 'Available',
        purchaseDate: toStringField(body.purchaseDate) || new Date().toISOString().slice(0, 10),
        specialtyDetail: toStringField(body.specialtyDetail),
      });
      res.status(result.ok ? 201 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to create vehicle.' });
    }
  });

  app.put('/api/vehicles/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const vehicleId = parsePositiveInt(req.params.id);
      const body = req.body || {};
      const year = parsePositiveInt(body.manufacturingYear);
      const cap = parsePositiveInt(body.seatingCapacity);
      if (!vehicleId || !toStringField(body.vehicleName) || !toStringField(body.vehicleModel) || !toStringField(body.registrationNumber) || !year || !cap) {
        res.status(400).json({ ok: false, error: 'Invalid vehicle update payload.' });
        return;
      }
      const result = await callCppBackend('update_vehicle', {
        vehicleId: String(vehicleId),
        vehicleType: toStringField(body.vehicleType) || 'Car',
        vehicleName: toStringField(body.vehicleName),
        vehicleModel: toStringField(body.vehicleModel),
        registrationNumber: toStringField(body.registrationNumber).toUpperCase(),
        color: toStringField(body.color) || 'White',
        manufacturingYear: String(year),
        fuelType: toStringField(body.fuelType) || 'Diesel',
        seatingCapacity: String(cap),
        driverName: toStringField(body.driverName) || 'Unassigned',
        status: toStringField(body.status) || 'Available',
        purchaseDate: toStringField(body.purchaseDate) || new Date().toISOString().slice(0, 10),
        specialtyDetail: toStringField(body.specialtyDetail),
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to update vehicle.' });
    }
  });

  app.delete('/api/vehicles/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const vehicleId = parsePositiveInt(req.params.id);
      if (!vehicleId) {
        res.status(400).json({ ok: false, error: 'Invalid vehicle ID.' });
        return;
      }
      const result = await callCppBackend('delete_vehicle', { vehicleId: String(vehicleId) });
      res.status(result.ok ? 200 : 404).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to delete vehicle.' });
    }
  });

  // Drivers CRUD
  app.get('/api/drivers', requireAuth, async (req: Request, res: Response) => {
    try {
      const search = toStringField(req.query.search);
      const result = await callCppBackend('list_drivers', { search });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to list drivers.' });
    }
  });

  app.post('/api/drivers', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (!toStringField(body.fullName) || !toStringField(body.phoneNumber) || !toStringField(body.licenseNumber)) {
        res.status(400).json({ ok: false, error: 'Full name, phone number, and license number are required.' });
        return;
      }
      const result = await callCppBackend('add_driver', {
        fullName: toStringField(body.fullName),
        phoneNumber: toStringField(body.phoneNumber),
        licenseNumber: toStringField(body.licenseNumber).toUpperCase(),
        licenseExpiryDate: toStringField(body.licenseExpiryDate),
        address: toStringField(body.address),
        assignedVehicle: toStringField(body.assignedVehicle) || 'Unassigned',
      });
      res.status(result.ok ? 201 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to create driver.' });
    }
  });

  app.put('/api/drivers/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const driverId = parsePositiveInt(req.params.id);
      const body = req.body || {};
      if (!driverId || !toStringField(body.fullName) || !toStringField(body.phoneNumber) || !toStringField(body.licenseNumber)) {
        res.status(400).json({ ok: false, error: 'Invalid driver update payload.' });
        return;
      }
      const result = await callCppBackend('update_driver', {
        driverId: String(driverId),
        fullName: toStringField(body.fullName),
        phoneNumber: toStringField(body.phoneNumber),
        licenseNumber: toStringField(body.licenseNumber).toUpperCase(),
        licenseExpiryDate: toStringField(body.licenseExpiryDate),
        address: toStringField(body.address),
        assignedVehicle: toStringField(body.assignedVehicle) || 'Unassigned',
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to update driver.' });
    }
  });

  app.delete('/api/drivers/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const driverId = parsePositiveInt(req.params.id);
      if (!driverId) {
        res.status(400).json({ ok: false, error: 'Invalid driver ID.' });
        return;
      }
      const result = await callCppBackend('delete_driver', { driverId: String(driverId) });
      res.status(result.ok ? 200 : 404).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to delete driver.' });
    }
  });

  // Trips CRUD
  app.get('/api/trips', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('list_trips');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to list trips.' });
    }
  });

  app.post('/api/trips', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const distance = parsePositiveFloat(body.distance);
      if (!toStringField(body.vehicle) || !toStringField(body.driver) || !toStringField(body.startLocation) || !toStringField(body.destination) || !distance) {
        res.status(400).json({ ok: false, error: 'Vehicle, driver, origin, destination, and positive distance are required.' });
        return;
      }
      const result = await callCppBackend('add_trip', {
        vehicle: toStringField(body.vehicle),
        driver: toStringField(body.driver),
        startLocation: toStringField(body.startLocation),
        destination: toStringField(body.destination),
        departureDate: toStringField(body.departureDate),
        returnDate: toStringField(body.returnDate),
        distance: String(distance),
        status: toStringField(body.status) || 'Scheduled',
      });
      res.status(result.ok ? 201 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to create trip.' });
    }
  });

  app.put('/api/trips/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const tripId = parsePositiveInt(req.params.id);
      const body = req.body || {};
      const distance = parsePositiveFloat(body.distance);
      if (!tripId || !toStringField(body.vehicle) || !toStringField(body.driver) || !toStringField(body.startLocation) || !toStringField(body.destination) || !distance) {
        res.status(400).json({ ok: false, error: 'Invalid trip update payload.' });
        return;
      }
      const result = await callCppBackend('update_trip', {
        tripId: String(tripId),
        vehicle: toStringField(body.vehicle),
        driver: toStringField(body.driver),
        startLocation: toStringField(body.startLocation),
        destination: toStringField(body.destination),
        departureDate: toStringField(body.departureDate),
        returnDate: toStringField(body.returnDate),
        distance: String(distance),
        status: toStringField(body.status) || 'Scheduled',
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to update trip.' });
    }
  });

  app.delete('/api/trips/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const tripId = parsePositiveInt(req.params.id);
      if (!tripId) {
        res.status(400).json({ ok: false, error: 'Invalid trip ID.' });
        return;
      }
      const result = await callCppBackend('delete_trip', { tripId: String(tripId) });
      res.status(result.ok ? 200 : 404).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to delete trip.' });
    }
  });

  // Maintenance CRUD
  app.get('/api/maintenance', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('list_maintenance');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to list maintenance records.' });
    }
  });

  app.post('/api/maintenance', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const cost = parseNonNegativeFloat(body.cost);
      if (!toStringField(body.vehicle) || !toStringField(body.maintenanceType) || cost === null) {
        res.status(400).json({ ok: false, error: 'Vehicle, maintenance type, and non-negative cost are required.' });
        return;
      }
      const result = await callCppBackend('add_maintenance', {
        vehicle: toStringField(body.vehicle),
        maintenanceType: toStringField(body.maintenanceType),
        maintenanceDate: toStringField(body.maintenanceDate),
        description: toStringField(body.description),
        cost: String(cost),
        nextServiceDate: toStringField(body.nextServiceDate),
      });
      res.status(result.ok ? 201 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to add maintenance record.' });
    }
  });

  app.delete('/api/maintenance/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const recordId = parsePositiveInt(req.params.id);
      if (!recordId) {
        res.status(400).json({ ok: false, error: 'Invalid maintenance record ID.' });
        return;
      }
      const result = await callCppBackend('delete_maintenance', { recordId: String(recordId) });
      res.status(result.ok ? 200 : 404).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to delete maintenance record.' });
    }
  });

  // Challans & Invoice Bills CRUD
  app.get('/api/challans', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('list_challans');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to list challan invoices.' });
    }
  });

  app.post('/api/challans', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const wheelCount = parsePositiveInt(body.wheelCount);
      const distanceKm = parsePositiveFloat(body.distanceKm);
      const loadTons = parsePositiveFloat(body.loadTons);
      if (
        !toStringField(body.vehicleName) ||
        !toStringField(body.startLocation) ||
        !toStringField(body.destination) ||
        !wheelCount ||
        wheelCount < 4 ||
        !distanceKm ||
        !loadTons
      ) {
        res.status(400).json({
          ok: false,
          error: 'Vehicle, origin, destination, wheeler count (>=4), positive distance, and load (tons) are required.',
        });
        return;
      }
      const result = await callCppBackend('add_challan', {
        issueDate: toStringField(body.issueDate) || new Date().toISOString().slice(0, 10),
        vehicleName: toStringField(body.vehicleName),
        driverName: toStringField(body.driverName) || 'Unassigned',
        consignor: toStringField(body.consignor) || 'Central Dispatch',
        consignee: toStringField(body.consignee) || 'Destination Consignee',
        startLocation: toStringField(body.startLocation),
        destination: toStringField(body.destination),
        cargoDescription: toStringField(body.cargoDescription) || 'Commercial Freight',
        wheelCount: String(wheelCount),
        distanceKm: String(distanceKm),
        loadTons: String(loadTons),
        status: toStringField(body.status) || 'Pending',
      });
      res.status(result.ok ? 201 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to create challan invoice.' });
    }
  });

  app.put('/api/challans/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const challanId = parsePositiveInt(req.params.id);
      const status = toStringField(req.body?.status);
      if (!challanId || !status) {
        res.status(400).json({ ok: false, error: 'Invalid challan ID or status.' });
        return;
      }
      const result = await callCppBackend('update_challan', {
        challanId: String(challanId),
        status,
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to update challan status.' });
    }
  });

  app.delete('/api/challans/:id', requireAuth, async (req: Request, res: Response) => {
    try {
      const challanId = parsePositiveInt(req.params.id);
      if (!challanId) {
        res.status(400).json({ ok: false, error: 'Invalid challan ID.' });
        return;
      }
      const result = await callCppBackend('delete_challan', { challanId: String(challanId) });
      res.status(result.ok ? 200 : 404).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to delete challan.' });
    }
  });

  // Reports
  app.get('/api/reports', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('get_reports');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to generate reports.' });
    }
  });

  // Settings
  app.get('/api/settings', requireAuth, async (_req: Request, res: Response) => {
    try {
      const result = await callCppBackend('get_admin');
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to load profile.' });
    }
  });

  app.put('/api/settings/profile', requireAuth, async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      if (!toStringField(body.fullName) || !toStringField(body.email)) {
        res.status(400).json({ ok: false, error: 'Full name and email are required.' });
        return;
      }
      const result = await callCppBackend('update_admin_profile', {
        fullName: toStringField(body.fullName),
        email: toStringField(body.email),
        role: toStringField(body.role) || 'Fleet Operations Director',
        department: toStringField(body.department) || 'Central Dispatch',
      });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to update profile.' });
    }
  });

  app.put('/api/settings/password', requireAuth, async (req: Request, res: Response) => {
    try {
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      if (!currentPassword || newPassword.length < 6) {
        res.status(400).json({ ok: false, error: 'Current password is required and new password must be at least 6 characters.' });
        return;
      }
      const result = await callCppBackend('change_admin_password', { currentPassword, newPassword });
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err?.message || 'Failed to change password.' });
    }
  });

  // Serve standalone HTML5/CSS3/JS frontend pages under /classic if requested
  if (fs.existsSync(FRONTEND_CLASSIC_DIR)) {
    app.use('/classic', express.static(FRONTEND_CLASSIC_DIR));
  }

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Transport Management System running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
