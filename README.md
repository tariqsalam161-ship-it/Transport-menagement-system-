# Transport Management System (C++ OOP + Modern Web SaaS)

A complete commercial-grade **Transport Management System** powered by an authentic **C++17 Object-Oriented Programming (OOP) backend** (`backend/`) connected via a Node/Express API bridge (`server.ts`) to a responsive modern web dashboard (`src/` and `frontend/`), with permanent file storage (`data/*.txt`).

---

## Project Structure

```text
TransportManagementSystem/
├── backend/
│   ├── Admin.h / Admin.cpp                     # Encapsulation & salted SHA-256 authentication
│   ├── Driver.h / Driver.cpp                   # Driver model with Vehicle* Aggregation
│   ├── Maintenance.h / Maintenance.cpp         # Service records & cost tracking
│   ├── Trip.h / Trip.cpp                       # Trip dispatch with Vehicle* & Driver* Aggregation
│   ├── Vehicle.h / Vehicle.cpp                 # Abstract base Vehicle + Car, Bus, Truck subclasses
│   ├── TransportManagementSystem.h / .cpp      # Composition, file I/O, CRUD, overloaded lookups
│   ├── JsonUtil.h                              # Zero-dependency JSON & pipe-delimited serializer
│   └── main.cpp                                # Dual-mode entry point (Console CLI & --api JSON bridge)
├── data/
│   ├── vehicles.txt                            # Persistent vehicle fleet records
│   ├── drivers.txt                             # Persistent driver roster
│   ├── trips.txt                               # Persistent trip history
│   ├── maintenance.txt                         # Persistent maintenance ledger
│   └── admin.txt                               # Salted SHA-256 admin credentials & profile
├── frontend/                                   # Standalone HTML5 / CSS3 / JS pages (/classic/*.html)
├── src/                                        # Primary React + Tailwind + Motion SaaS UI
├── server.ts                                   # Express bridge invoking compiled C++ binary
├── Makefile                                    # C++17 build configuration
└── README.md
```

---

## C++ OOP Concepts Implemented

1. **Encapsulation**:
   - All domain classes (`Vehicle`, `Car`, `Bus`, `Truck`, `Driver`, `Trip`, `Maintenance`, `Admin`) store attributes as `private`/`protected` members and expose validated public getter/setter methods (e.g., `setManufacturingYear()`, `setSeatingCapacity()`, `setDistanceKm()`, `setCost()`, `setStatus()`).
2. **Inheritance**:
   - `Car`, `Bus`, and `Truck` publicly inherit from the base `Vehicle` class, reusing shared identity/registration/status attributes while adding subclass-specific fields (`bodyStyle`, `routeClass`, `payloadCapacityTons`).
3. **Polymorphism**:
   - `Vehicle` declares pure virtual and virtual methods (`getVehicleType()`, `calculateOperationalRatePerKm()`, `getOperationalProfile()`, `serialize()`, `toJson()`, `displaySummary()`) with `virtual ~Vehicle()`.
   - `TransportManagementSystem` stores `std::vector<std::unique_ptr<Vehicle>>` and dispatches polymorphic rate calculations and profiles dynamically at runtime.
   - Function overloading is implemented in `TransportManagementSystem::findVehicle(int)` vs `findVehicle(const std::string&)` and `searchVehicles(...)`.
4. **Composition**:
   - `TransportManagementSystem` owns the lifetimes of `vehicles` (`std::unique_ptr<Vehicle>`), `drivers`, `trips`, `maintenanceRecords`, and `adminAccount` (`std::unique_ptr<Admin>`). Destroying the system cleanly releases all owned objects.
5. **Aggregation**:
   - `Trip` holds non-owning pointers `Vehicle* vehicleRef` and `Driver* driverRef` (and `Driver` holds `Vehicle* linkedVehicle`) bound via `TransportManagementSystem::bindAggregations()`, connecting independently managed entities without owning their lifetimes.

---

## Compilation & Running Instructions

### 1. Compile the C++ Backend
```bash
make
# Or manually:
g++ -std=c++17 -O2 -Wall -Wextra -Ibackend \
  backend/main.cpp backend/Vehicle.cpp backend/Driver.cpp \
  backend/Trip.cpp backend/Maintenance.cpp backend/Admin.cpp \
  backend/TransportManagementSystem.cpp -o backend/tms_engine
```

### 2. Run the Full-Stack Web Application
```bash
npm install
npm run dev
```
Open `http://localhost:3000` (primary SaaS UI) or `http://localhost:3000/classic/login.html` (standalone HTML5/CSS3/JS pages).

### 3. Run the C++ Console Mode Directly (Optional)
```bash
./backend/tms_engine
```

---

## Demo Login Credentials
- **Username**: `admin`
- **Password**: `admin123`
