#include "TransportManagementSystem.h"
#include "JsonUtil.h"
#include <algorithm>
#include <cctype>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <map>
#include <sstream>
#include <stdexcept>

TransportManagementSystem::TransportManagementSystem(const std::string& dataDirectory)
    : dataDir(dataDirectory),
      adminAccount(std::make_unique<Admin>()),
      nextVehicleId(1001),
      nextDriverId(2001),
      nextTripId(3001),
      nextMaintenanceId(4001),
      nextChallanId(5001) {
    loadAll();
}

TransportManagementSystem::~TransportManagementSystem() = default;

std::string TransportManagementSystem::toLower(const std::string& s) {
    std::string out = s;
    std::transform(out.begin(), out.end(), out.begin(),
                   [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return out;
}

bool TransportManagementSystem::containsIgnoreCase(const std::string& haystack, const std::string& needle) {
    if (needle.empty()) return true;
    return toLower(haystack).find(toLower(needle)) != std::string::npos;
}

std::unique_ptr<Vehicle> TransportManagementSystem::createVehicleInstance(
    int id, const std::string& type, const std::string& name, const std::string& model,
    const std::string& regNumber, const std::string& color, int year,
    const std::string& fuel, int capacity, const std::string& driver,
    const std::string& status, const std::string& purchaseDate,
    const std::string& specialty) const {

    if (type == "Car") {
        return std::make_unique<Car>(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate, specialty);
    } else if (type == "Bus") {
        return std::make_unique<Bus>(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate, specialty);
    } else if (type == "Truck") {
        double tons = 18.0;
        if (!specialty.empty()) {
            try { tons = std::stod(specialty); } catch (...) { tons = 18.0; }
        }
        return std::make_unique<Truck>(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate, tons);
    }
    throw std::invalid_argument("Vehicle type must be Car, Bus, or Truck.");
}

void TransportManagementSystem::bindAggregations() {
    for (auto& d : drivers) {
        d.linkVehicle(findVehicleByNameOrReg(d.getAssignedVehicle()));
    }
    for (auto& t : trips) {
        t.bindEntities(findVehicleByNameOrReg(t.getVehicleName()), findDriver(t.getDriverName()));
    }
    for (auto& m : maintenanceRecords) {
        m.bindVehicle(findVehicleByNameOrReg(m.getVehicleName()));
    }
}

void TransportManagementSystem::loadAll() {
    loadVehicles();
    loadDrivers();
    loadTrips();
    loadMaintenance();
    loadChallans();
    loadAdmin();
    bindAggregations();
}

void TransportManagementSystem::saveAll() const {
    saveVehicles();
    saveDrivers();
    saveTrips();
    saveMaintenance();
    saveChallans();
    saveAdmin();
}

void TransportManagementSystem::loadVehicles() {
    vehicles.clear();
    nextVehicleId = 1001;
    std::ifstream in(dataDir + "/vehicles.txt");
    if (!in.is_open()) return;

    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto f = JsonUtil::splitPipeLine(line);
        if (f.size() < 12) continue;
        try {
            int id = std::stoi(f[0]);
            std::string type = f[1];
            std::string name = f[2];
            std::string model = f[3];
            std::string reg = f[4];
            std::string color = f[5];
            int year = std::stoi(f[6]);
            std::string fuel = f[7];
            int cap = std::stoi(f[8]);
            std::string driver = f[9];
            std::string status = f[10];
            std::string pdate = f[11];
            std::string spec = f.size() >= 13 ? f[12] : "";

            vehicles.push_back(createVehicleInstance(id, type, name, model, reg, color, year, fuel, cap, driver, status, pdate, spec));
            if (id >= nextVehicleId) nextVehicleId = id + 1;
        } catch (...) {
            continue;
        }
    }
}

void TransportManagementSystem::saveVehicles() const {
    std::ofstream out(dataDir + "/vehicles.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to vehicles.txt");
    for (const auto& v : vehicles) {
        out << v->serialize() << "\n";
    }
}

void TransportManagementSystem::loadDrivers() {
    drivers.clear();
    nextDriverId = 2001;
    std::ifstream in(dataDir + "/drivers.txt");
    if (!in.is_open()) return;

    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto f = JsonUtil::splitPipeLine(line);
        if (f.size() < 7) continue;
        try {
            int id = std::stoi(f[0]);
            drivers.emplace_back(id, f[1], f[2], f[3], f[4], f[5], f[6]);
            if (id >= nextDriverId) nextDriverId = id + 1;
        } catch (...) {
            continue;
        }
    }
}

void TransportManagementSystem::saveDrivers() const {
    std::ofstream out(dataDir + "/drivers.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to drivers.txt");
    for (const auto& d : drivers) {
        out << d.serialize() << "\n";
    }
}

void TransportManagementSystem::loadTrips() {
    trips.clear();
    nextTripId = 3001;
    std::ifstream in(dataDir + "/trips.txt");
    if (!in.is_open()) return;

    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto f = JsonUtil::splitPipeLine(line);
        if (f.size() < 9) continue;
        try {
            int id = std::stoi(f[0]);
            double dist = std::stod(f[7]);
            trips.emplace_back(id, f[1], f[2], f[3], f[4], f[5], f[6], dist, f[8]);
            if (id >= nextTripId) nextTripId = id + 1;
        } catch (...) {
            continue;
        }
    }
}

void TransportManagementSystem::saveTrips() const {
    std::ofstream out(dataDir + "/trips.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to trips.txt");
    for (const auto& t : trips) {
        out << t.serialize() << "\n";
    }
}

void TransportManagementSystem::loadMaintenance() {
    maintenanceRecords.clear();
    nextMaintenanceId = 4001;
    std::ifstream in(dataDir + "/maintenance.txt");
    if (!in.is_open()) return;

    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto f = JsonUtil::splitPipeLine(line);
        if (f.size() < 7) continue;
        try {
            int id = std::stoi(f[0]);
            double cost = std::stod(f[5]);
            maintenanceRecords.emplace_back(id, f[1], f[2], f[3], f[4], cost, f[6]);
            if (id >= nextMaintenanceId) nextMaintenanceId = id + 1;
        } catch (...) {
            continue;
        }
    }
}

void TransportManagementSystem::saveMaintenance() const {
    std::ofstream out(dataDir + "/maintenance.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to maintenance.txt");
    for (const auto& m : maintenanceRecords) {
        out << m.serialize() << "\n";
    }
}

void TransportManagementSystem::loadChallans() {
    challans.clear();
    nextChallanId = 5001;
    std::ifstream in(dataDir + "/challans.txt");
    if (!in.is_open()) return;

    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto f = JsonUtil::splitPipeLine(line);
        if (f.size() < 14) continue;
        try {
            int id = std::stoi(f[0]);
            int wheels = std::stoi(f[10]);
            double dist = std::stod(f[11]);
            double load = std::stod(f[12]);
            challans.emplace_back(id, f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], wheels, dist, load, f[13]);
            if (id >= nextChallanId) nextChallanId = id + 1;
        } catch (...) {
            continue;
        }
    }
}

void TransportManagementSystem::saveChallans() const {
    std::ofstream out(dataDir + "/challans.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to challans.txt");
    for (const auto& c : challans) {
        out << c.serialize() << "\n";
    }
}

void TransportManagementSystem::loadAdmin() {
    std::ifstream in(dataDir + "/admin.txt");
    if (in.is_open()) {
        std::string line;
        if (std::getline(in, line) && !line.empty()) {
            auto f = JsonUtil::splitPipeLine(line);
            if (f.size() >= 7) {
                adminAccount = std::make_unique<Admin>(f[0], f[1], f[2], f[3], f[4], f[5], f[6]);
                return;
            }
        }
    }
    adminAccount = std::make_unique<Admin>();
    saveAdmin();
}

void TransportManagementSystem::saveAdmin() const {
    std::ofstream out(dataDir + "/admin.txt", std::ios::trunc);
    if (!out.is_open()) throw std::runtime_error("Unable to write to admin.txt");
    out << adminAccount->serialize() << "\n";
}

Vehicle* TransportManagementSystem::findVehicle(int id) const {
    for (const auto& v : vehicles) {
        if (v->getVehicleId() == id) return v.get();
    }
    return nullptr;
}

Vehicle* TransportManagementSystem::findVehicle(const std::string& regNumber) const {
    std::string target = toLower(regNumber);
    for (const auto& v : vehicles) {
        if (toLower(v->getRegistrationNumber()) == target) return v.get();
    }
    return nullptr;
}

Vehicle* TransportManagementSystem::findVehicleByNameOrReg(const std::string& key) const {
    if (key.empty()) return nullptr;
    std::string lowerKey = toLower(key);
    for (const auto& v : vehicles) {
        if (toLower(v->getVehicleName()) == lowerKey ||
            toLower(v->getRegistrationNumber()) == lowerKey ||
            toLower(v->getVehicleName() + " (" + v->getRegistrationNumber() + ")") == lowerKey) {
            return v.get();
        }
    }
    return nullptr;
}

Driver* TransportManagementSystem::findDriver(int id) const {
    for (auto& d : const_cast<std::vector<Driver>&>(drivers)) {
        if (d.getDriverId() == id) return &d;
    }
    return nullptr;
}

Driver* TransportManagementSystem::findDriver(const std::string& fullName) const {
    std::string target = toLower(fullName);
    for (auto& d : const_cast<std::vector<Driver>&>(drivers)) {
        if (toLower(d.getFullName()) == target) return &d;
    }
    return nullptr;
}

std::vector<Vehicle*> TransportManagementSystem::searchVehicles(const std::string& query) const {
    return searchVehicles(query, "All", "All");
}

std::vector<Vehicle*> TransportManagementSystem::searchVehicles(const std::string& query,
                                                                const std::string& typeFilter,
                                                                const std::string& statusFilter) const {
    std::vector<Vehicle*> matches;
    for (const auto& v : vehicles) {
        if (!typeFilter.empty() && typeFilter != "All" && v->getVehicleType() != typeFilter) continue;
        if (!statusFilter.empty() && statusFilter != "All" && v->getStatus() != statusFilter) continue;
        if (!query.empty()) {
            bool hit = containsIgnoreCase(std::to_string(v->getVehicleId()), query) ||
                       containsIgnoreCase(v->getVehicleName(), query) ||
                       containsIgnoreCase(v->getVehicleModel(), query) ||
                       containsIgnoreCase(v->getRegistrationNumber(), query) ||
                       containsIgnoreCase(v->getDriverName(), query) ||
                       containsIgnoreCase(v->getColor(), query);
            if (!hit) continue;
        }
        matches.push_back(v.get());
    }
    return matches;
}

std::vector<Driver*> TransportManagementSystem::searchDrivers(const std::string& query) const {
    std::vector<Driver*> matches;
    for (auto& d : const_cast<std::vector<Driver>&>(drivers)) {
        if (!query.empty()) {
            bool hit = containsIgnoreCase(std::to_string(d.getDriverId()), query) ||
                       containsIgnoreCase(d.getFullName(), query) ||
                       containsIgnoreCase(d.getPhoneNumber(), query) ||
                       containsIgnoreCase(d.getLicenseNumber(), query) ||
                       containsIgnoreCase(d.getAssignedVehicle(), query);
            if (!hit) continue;
        }
        matches.push_back(&d);
    }
    return matches;
}

bool TransportManagementSystem::isDuplicateRegistration(const std::string& regNumber, int excludeId) const {
    std::string target = toLower(regNumber);
    for (const auto& v : vehicles) {
        if (v->getVehicleId() != excludeId && toLower(v->getRegistrationNumber()) == target) {
            return true;
        }
    }
    return false;
}

bool TransportManagementSystem::isDuplicateLicense(const std::string& licenseNumber, int excludeId) const {
    std::string target = toLower(licenseNumber);
    for (const auto& d : drivers) {
        if (d.getDriverId() != excludeId && toLower(d.getLicenseNumber()) == target) {
            return true;
        }
    }
    return false;
}

const Vehicle* TransportManagementSystem::addVehicle(
    const std::string& type, const std::string& name, const std::string& model,
    const std::string& regNumber, const std::string& color, int year,
    const std::string& fuel, int capacity, const std::string& driver,
    const std::string& status, const std::string& purchaseDate,
    const std::string& specialty) {

    if (isDuplicateRegistration(regNumber)) {
        throw std::invalid_argument("Registration number '" + regNumber + "' already exists in the fleet.");
    }
    int id = nextVehicleId++;
    auto v = createVehicleInstance(id, type, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate, specialty);
    const Vehicle* ptr = v.get();
    vehicles.push_back(std::move(v));
    bindAggregations();
    saveVehicles();
    return ptr;
}

const Vehicle* TransportManagementSystem::updateVehicle(
    int id, const std::string& type, const std::string& name, const std::string& model,
    const std::string& regNumber, const std::string& color, int year,
    const std::string& fuel, int capacity, const std::string& driver,
    const std::string& status, const std::string& purchaseDate,
    const std::string& specialty) {

    if (isDuplicateRegistration(regNumber, id)) {
        throw std::invalid_argument("Registration number '" + regNumber + "' is already assigned to another vehicle.");
    }
    for (auto& v : vehicles) {
        if (v->getVehicleId() == id) {
            v = createVehicleInstance(id, type, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate, specialty);
            bindAggregations();
            saveVehicles();
            return v.get();
        }
    }
    throw std::invalid_argument("Vehicle ID not found.");
}

void TransportManagementSystem::deleteVehicle(int id) {
    auto it = std::remove_if(vehicles.begin(), vehicles.end(),
                             [id](const std::unique_ptr<Vehicle>& v) { return v->getVehicleId() == id; });
    if (it == vehicles.end()) throw std::invalid_argument("Vehicle ID not found.");
    vehicles.erase(it, vehicles.end());
    bindAggregations();
    saveVehicles();
}

const Driver& TransportManagementSystem::addDriver(
    const std::string& fullName, const std::string& phone,
    const std::string& licenseNumber, const std::string& expiryDate,
    const std::string& address, const std::string& assignedVehicle) {

    if (isDuplicateLicense(licenseNumber)) {
        throw std::invalid_argument("Driving license '" + licenseNumber + "' is already registered.");
    }
    int id = nextDriverId++;
    drivers.emplace_back(id, fullName, phone, licenseNumber, expiryDate, address, assignedVehicle);
    bindAggregations();
    saveDrivers();
    return drivers.back();
}

const Driver& TransportManagementSystem::updateDriver(
    int id, const std::string& fullName, const std::string& phone,
    const std::string& licenseNumber, const std::string& expiryDate,
    const std::string& address, const std::string& assignedVehicle) {

    if (isDuplicateLicense(licenseNumber, id)) {
        throw std::invalid_argument("Driving license '" + licenseNumber + "' is already assigned to another driver.");
    }
    for (auto& d : drivers) {
        if (d.getDriverId() == id) {
            d.setFullName(fullName);
            d.setPhoneNumber(phone);
            d.setLicenseNumber(licenseNumber);
            d.setLicenseExpiryDate(expiryDate);
            d.setAddress(address);
            d.setAssignedVehicle(assignedVehicle);
            bindAggregations();
            saveDrivers();
            return d;
        }
    }
    throw std::invalid_argument("Driver ID not found.");
}

void TransportManagementSystem::deleteDriver(int id) {
    auto it = std::remove_if(drivers.begin(), drivers.end(),
                             [id](const Driver& d) { return d.getDriverId() == id; });
    if (it == drivers.end()) throw std::invalid_argument("Driver ID not found.");
    drivers.erase(it, drivers.end());
    bindAggregations();
    saveDrivers();
}

const Trip& TransportManagementSystem::addTrip(
    const std::string& vehicleName, const std::string& driverName,
    const std::string& startLoc, const std::string& dest,
    const std::string& depDate, const std::string& retDate,
    double distance, const std::string& status) {

    int id = nextTripId++;
    trips.emplace_back(id, vehicleName, driverName, startLoc, dest, depDate, retDate, distance, status);
    bindAggregations();
    saveTrips();
    return trips.back();
}

const Trip& TransportManagementSystem::updateTrip(
    int id, const std::string& vehicleName, const std::string& driverName,
    const std::string& startLoc, const std::string& dest,
    const std::string& depDate, const std::string& retDate,
    double distance, const std::string& status) {

    for (auto& t : trips) {
        if (t.getTripId() == id) {
            t.setVehicleName(vehicleName);
            t.setDriverName(driverName);
            t.setStartLocation(startLoc);
            t.setDestination(dest);
            t.setDepartureDate(depDate);
            t.setReturnDate(retDate);
            t.setDistanceKm(distance);
            t.setTripStatus(status);
            bindAggregations();
            saveTrips();
            return t;
        }
    }
    throw std::invalid_argument("Trip ID not found.");
}

void TransportManagementSystem::deleteTrip(int id) {
    auto it = std::remove_if(trips.begin(), trips.end(),
                             [id](const Trip& t) { return t.getTripId() == id; });
    if (it == trips.end()) throw std::invalid_argument("Trip ID not found.");
    trips.erase(it, trips.end());
    saveTrips();
}

const Maintenance& TransportManagementSystem::addMaintenance(
    const std::string& vehicleName, const std::string& type,
    const std::string& date, const std::string& desc,
    double cost, const std::string& nextDate) {

    int id = nextMaintenanceId++;
    maintenanceRecords.emplace_back(id, vehicleName, type, date, desc, cost, nextDate);
    bindAggregations();
    saveMaintenance();
    return maintenanceRecords.back();
}

void TransportManagementSystem::deleteMaintenance(int id) {
    auto it = std::remove_if(maintenanceRecords.begin(), maintenanceRecords.end(),
                             [id](const Maintenance& m) { return m.getRecordId() == id; });
    if (it == maintenanceRecords.end()) throw std::invalid_argument("Maintenance record ID not found.");
    maintenanceRecords.erase(it, maintenanceRecords.end());
    saveMaintenance();
}

const Challan& TransportManagementSystem::addChallan(
    const std::string& issueDate, const std::string& vehicleName,
    const std::string& driverName, const std::string& consignor,
    const std::string& consignee, const std::string& origin,
    const std::string& destination, const std::string& cargoDescription,
    int wheelCount, double distanceKm, double loadTons,
    const std::string& status) {

    int id = nextChallanId++;
    std::string chNumber = "CH-" + std::to_string(id);
    std::string st = status.empty() ? "Pending" : status;
    challans.emplace_back(
        id, chNumber, issueDate, vehicleName, driverName,
        consignor, consignee, origin, destination, cargoDescription,
        wheelCount, distanceKm, loadTons, st);
    saveChallans();
    return challans.back();
}

const Challan& TransportManagementSystem::updateChallanStatus(int id, const std::string& status) {
    for (auto& c : challans) {
        if (c.getChallanId() == id) {
            c.setStatus(status);
            saveChallans();
            return c;
        }
    }
    throw std::invalid_argument("Challan ID not found.");
}

void TransportManagementSystem::deleteChallan(int id) {
    auto it = std::remove_if(challans.begin(), challans.end(),
                             [id](const Challan& c) { return c.getChallanId() == id; });
    if (it == challans.end()) throw std::invalid_argument("Challan ID not found.");
    challans.erase(it, challans.end());
    saveChallans();
}

std::string TransportManagementSystem::executeJsonCommand(const std::string& requestJson) {
    try {
        auto root = JsonUtil::MiniJsonParser::parseFlatObject(requestJson);
        std::string action = root["action"];
        auto payload = JsonUtil::MiniJsonParser::parseFlatObject(root["payload"]);

        if (action == "login") {
            std::string user = payload["username"];
            std::string pass = payload["password"];
            if (!adminAccount->verifyCredentials(user, pass)) {
                return "{\"ok\":false,\"error\":\"Invalid username or password. Please verify your credentials.\"}";
            }
            return "{\"ok\":true,\"data\":{\"admin\":" + adminAccount->toJson() + "}}";
        }

        if (action == "get_dashboard") {
            int available = 0, inUse = 0, maint = 0;
            int cars = 0, buses = 0, trucks = 0;
            for (const auto& v : vehicles) {
                if (v->getStatus() == "Available") ++available;
                else if (v->getStatus() == "In Use") ++inUse;
                else ++maint;

                if (v->getVehicleType() == "Car") ++cars;
                else if (v->getVehicleType() == "Bus") ++buses;
                else if (v->getVehicleType() == "Truck") ++trucks;
            }

            double totalMaintCost = 0.0;
            for (const auto& m : maintenanceRecords) totalMaintCost += m.getCost();

            double totalDistance = 0.0;
            std::map<std::string, int> monthCounts;
            for (const auto& t : trips) {
                totalDistance += t.getDistanceKm();
                if (t.getDepartureDate().size() >= 7) {
                    monthCounts[t.getDepartureDate().substr(0, 7)]++;
                }
            }

            std::ostringstream ss;
            ss << std::fixed << std::setprecision(2);
            ss << "{\"ok\":true,\"data\":{"
               << "\"stats\":{"
               << "\"totalVehicles\":" << vehicles.size() << ","
               << "\"availableVehicles\":" << available << ","
               << "\"vehiclesInUse\":" << inUse << ","
               << "\"vehiclesUnderMaintenance\":" << maint << ","
               << "\"totalDrivers\":" << drivers.size() << ","
               << "\"totalMaintenance\":" << maintenanceRecords.size() << ","
               << "\"totalTrips\":" << trips.size() << ","
               << "\"totalMaintenanceCost\":" << totalMaintCost << ","
               << "\"totalDistanceKm\":" << totalDistance
               << "},"
               << "\"categories\":{\"Car\":" << cars << ",\"Bus\":" << buses << ",\"Truck\":" << trucks << "},"
               << "\"monthlyTrips\":[";

            bool firstMonth = true;
            for (const auto& kv : monthCounts) {
                if (!firstMonth) ss << ",";
                ss << "{\"month\":" << JsonUtil::quote(kv.first) << ",\"count\":" << kv.second << "}";
                firstMonth = false;
            }
            ss << "],\"recentTrips\":[";
            int limit = 0;
            for (auto it = trips.rbegin(); it != trips.rend() && limit < 5; ++it, ++limit) {
                if (limit > 0) ss << ",";
                ss << it->toJson();
            }
            ss << "],\"maintenanceVehicles\":[";
            bool firstMaint = true;
            for (const auto& v : vehicles) {
                if (v->getStatus() == "Under Maintenance") {
                    if (!firstMaint) ss << ",";
                    ss << v->toJson();
                    firstMaint = false;
                }
            }
            ss << "],\"drivers\":[";
            for (size_t i = 0; i < drivers.size(); ++i) {
                if (i > 0) ss << ",";
                ss << drivers[i].toJson();
            }
            ss << "],\"maintenance\":[";
            for (size_t i = 0; i < maintenanceRecords.size(); ++i) {
                if (i > 0) ss << ",";
                ss << maintenanceRecords[i].toJson();
            }
            ss << "]}}";
            return ss.str();
        }

        if (action == "list_vehicles") {
            auto matched = searchVehicles(payload["search"], payload["type"], payload["status"]);
            std::ostringstream ss;
            ss << "{\"ok\":true,\"data\":[";
            for (size_t i = 0; i < matched.size(); ++i) {
                if (i > 0) ss << ",";
                ss << matched[i]->toJson();
            }
            ss << "]}";
            return ss.str();
        }

        if (action == "add_vehicle") {
            int year = std::stoi(payload["manufacturingYear"]);
            int cap = std::stoi(payload["seatingCapacity"]);
            const Vehicle* v = addVehicle(
                payload["vehicleType"], payload["vehicleName"], payload["vehicleModel"],
                payload["registrationNumber"], payload["color"], year,
                payload["fuelType"], cap, payload["driverName"],
                payload["status"], payload["purchaseDate"], payload["specialtyDetail"]);
            return "{\"ok\":true,\"data\":" + v->toJson() + "}";
        }

        if (action == "update_vehicle") {
            int id = std::stoi(payload["vehicleId"]);
            int year = std::stoi(payload["manufacturingYear"]);
            int cap = std::stoi(payload["seatingCapacity"]);
            const Vehicle* v = updateVehicle(
                id, payload["vehicleType"], payload["vehicleName"], payload["vehicleModel"],
                payload["registrationNumber"], payload["color"], year,
                payload["fuelType"], cap, payload["driverName"],
                payload["status"], payload["purchaseDate"], payload["specialtyDetail"]);
            return "{\"ok\":true,\"data\":" + v->toJson() + "}";
        }

        if (action == "delete_vehicle") {
            int id = std::stoi(payload["vehicleId"]);
            deleteVehicle(id);
            return "{\"ok\":true,\"data\":{\"deletedId\":" + std::to_string(id) + "}}";
        }

        if (action == "list_drivers") {
            auto matched = searchDrivers(payload["search"]);
            std::ostringstream ss;
            ss << "{\"ok\":true,\"data\":[";
            for (size_t i = 0; i < matched.size(); ++i) {
                if (i > 0) ss << ",";
                ss << matched[i]->toJson();
            }
            ss << "]}";
            return ss.str();
        }

        if (action == "add_driver") {
            const Driver& d = addDriver(
                payload["fullName"], payload["phoneNumber"], payload["licenseNumber"],
                payload["licenseExpiryDate"], payload["address"], payload["assignedVehicle"]);
            return "{\"ok\":true,\"data\":" + d.toJson() + "}";
        }

        if (action == "update_driver") {
            int id = std::stoi(payload["driverId"]);
            const Driver& d = updateDriver(
                id, payload["fullName"], payload["phoneNumber"], payload["licenseNumber"],
                payload["licenseExpiryDate"], payload["address"], payload["assignedVehicle"]);
            return "{\"ok\":true,\"data\":" + d.toJson() + "}";
        }

        if (action == "delete_driver") {
            int id = std::stoi(payload["driverId"]);
            deleteDriver(id);
            return "{\"ok\":true,\"data\":{\"deletedId\":" + std::to_string(id) + "}}";
        }

        if (action == "list_trips") {
            std::ostringstream ss;
            ss << "{\"ok\":true,\"data\":[";
            for (size_t i = 0; i < trips.size(); ++i) {
                if (i > 0) ss << ",";
                ss << trips[i].toJson();
            }
            ss << "]}";
            return ss.str();
        }

        if (action == "add_trip") {
            double dist = std::stod(payload["distance"]);
            const Trip& t = addTrip(
                payload["vehicle"], payload["driver"], payload["startLocation"],
                payload["destination"], payload["departureDate"], payload["returnDate"],
                dist, payload["status"]);
            return "{\"ok\":true,\"data\":" + t.toJson() + "}";
        }

        if (action == "update_trip") {
            int id = std::stoi(payload["tripId"]);
            double dist = std::stod(payload["distance"]);
            const Trip& t = updateTrip(
                id, payload["vehicle"], payload["driver"], payload["startLocation"],
                payload["destination"], payload["departureDate"], payload["returnDate"],
                dist, payload["status"]);
            return "{\"ok\":true,\"data\":" + t.toJson() + "}";
        }

        if (action == "delete_trip") {
            int id = std::stoi(payload["tripId"]);
            deleteTrip(id);
            return "{\"ok\":true,\"data\":{\"deletedId\":" + std::to_string(id) + "}}";
        }

        if (action == "list_maintenance") {
            std::ostringstream ss;
            ss << "{\"ok\":true,\"data\":[";
            for (size_t i = 0; i < maintenanceRecords.size(); ++i) {
                if (i > 0) ss << ",";
                ss << maintenanceRecords[i].toJson();
            }
            ss << "]}";
            return ss.str();
        }

        if (action == "add_maintenance") {
            double cost = std::stod(payload["cost"]);
            const Maintenance& m = addMaintenance(
                payload["vehicle"], payload["maintenanceType"], payload["maintenanceDate"],
                payload["description"], cost, payload["nextServiceDate"]);
            return "{\"ok\":true,\"data\":" + m.toJson() + "}";
        }

        if (action == "delete_maintenance") {
            int id = std::stoi(payload["recordId"]);
            deleteMaintenance(id);
            return "{\"ok\":true,\"data\":{\"deletedId\":" + std::to_string(id) + "}}";
        }

        if (action == "list_challans") {
            std::ostringstream ss;
            ss << "{\"ok\":true,\"data\":[";
            for (size_t i = 0; i < challans.size(); ++i) {
                if (i > 0) ss << ",";
                ss << challans[i].toJson();
            }
            ss << "]}";
            return ss.str();
        }

        if (action == "add_challan") {
            int wheels = std::stoi(payload["wheelCount"]);
            double dist = std::stod(payload["distanceKm"]);
            double load = std::stod(payload["loadTons"]);
            const Challan& c = addChallan(
                payload["issueDate"], payload["vehicleName"], payload["driverName"],
                payload["consignor"], payload["consignee"], payload["startLocation"],
                payload["destination"], payload["cargoDescription"],
                wheels, dist, load, payload["status"]);
            return "{\"ok\":true,\"data\":" + c.toJson() + "}";
        }

        if (action == "update_challan") {
            int id = std::stoi(payload["challanId"]);
            const Challan& c = updateChallanStatus(id, payload["status"]);
            return "{\"ok\":true,\"data\":" + c.toJson() + "}";
        }

        if (action == "delete_challan") {
            int id = std::stoi(payload["challanId"]);
            deleteChallan(id);
            return "{\"ok\":true,\"data\":{\"deletedId\":" + std::to_string(id) + "}}";
        }

        if (action == "get_reports") {
            int available = 0, inUse = 0, maint = 0;
            for (const auto& v : vehicles) {
                if (v->getStatus() == "Available") ++available;
                else if (v->getStatus() == "In Use") ++inUse;
                else ++maint;
            }
            double totalMaintCost = 0.0;
            for (const auto& m : maintenanceRecords) totalMaintCost += m.getCost();
            double totalDistance = 0.0;
            for (const auto& t : trips) totalDistance += t.getDistanceKm();

            std::ostringstream ss;
            ss << std::fixed << std::setprecision(2);
            ss << "{\"ok\":true,\"data\":{"
               << "\"summary\":{"
               << "\"totalVehicles\":" << vehicles.size() << ","
               << "\"availableVehicles\":" << available << ","
               << "\"vehiclesInUse\":" << inUse << ","
               << "\"vehiclesUnderMaintenance\":" << maint << ","
               << "\"totalDrivers\":" << drivers.size() << ","
               << "\"totalTrips\":" << trips.size() << ","
               << "\"totalMaintenanceRecords\":" << maintenanceRecords.size() << ","
               << "\"totalMaintenanceCost\":" << totalMaintCost << ","
               << "\"totalDistanceKm\":" << totalDistance
               << "},"
               << "\"vehicles\":[";
            for (size_t i = 0; i < vehicles.size(); ++i) {
                if (i > 0) ss << ",";
                ss << vehicles[i]->toJson();
            }
            ss << "],\"drivers\":[";
            for (size_t i = 0; i < drivers.size(); ++i) {
                if (i > 0) ss << ",";
                ss << drivers[i].toJson();
            }
            ss << "],\"trips\":[";
            for (size_t i = 0; i < trips.size(); ++i) {
                if (i > 0) ss << ",";
                ss << trips[i].toJson();
            }
            ss << "],\"maintenance\":[";
            for (size_t i = 0; i < maintenanceRecords.size(); ++i) {
                if (i > 0) ss << ",";
                ss << maintenanceRecords[i].toJson();
            }
            ss << "]}}";
            return ss.str();
        }

        if (action == "get_admin") {
            return "{\"ok\":true,\"data\":" + adminAccount->toJson() + "}";
        }

        if (action == "update_admin_profile") {
            adminAccount->setFullName(payload["fullName"]);
            adminAccount->setEmail(payload["email"]);
            adminAccount->setRole(payload["role"]);
            adminAccount->setDepartment(payload["department"]);
            saveAdmin();
            return "{\"ok\":true,\"data\":" + adminAccount->toJson() + "}";
        }

        if (action == "change_admin_password") {
            std::string currentPw = payload["currentPassword"];
            std::string newPw = payload["newPassword"];
            if (!adminAccount->verifyPassword(currentPw)) {
                return "{\"ok\":false,\"error\":\"Current password is incorrect.\"}";
            }
            adminAccount->setPassword(newPw);
            saveAdmin();
            return "{\"ok\":true,\"data\":{\"updated\":true}}";
        }

        return "{\"ok\":false,\"error\":\"Unknown API action.\"}";
    } catch (const std::exception& ex) {
        return std::string("{\"ok\":false,\"error\":") + JsonUtil::quote(ex.what()) + "}";
    }
}

void TransportManagementSystem::runConsoleMenu() {
    std::cout << "=== Transport Management System (C++ OOP Console) ===\n";
    std::string user, pass;
    std::cout << "Username: ";
    std::getline(std::cin, user);
    std::cout << "Password: ";
    std::getline(std::cin, pass);

    if (!adminAccount->verifyCredentials(user, pass)) {
        std::cout << "Authentication failed.\n";
        return;
    }

    int choice = -1;
    while (choice != 0) {
        std::cout << "\n--- Fleet Operations Menu ---\n"
                  << "1. List All Vehicles (" << vehicles.size() << ")\n"
                  << "2. List All Drivers (" << drivers.size() << ")\n"
                  << "3. List All Trips (" << trips.size() << ")\n"
                  << "4. List Maintenance Records (" << maintenanceRecords.size() << ")\n"
                  << "0. Exit\nChoice: ";
        if (!(std::cin >> choice)) break;
        std::cin.ignore();

        if (choice == 1) {
            for (const auto& v : vehicles) v->displaySummary(std::cout);
        } else if (choice == 2) {
            for (const auto& d : drivers) {
                std::cout << "[" << d.getDriverId() << "] " << d.getFullName()
                          << " | License: " << d.getLicenseNumber()
                          << " | Vehicle: " << d.getAssignedVehicle() << "\n";
            }
        } else if (choice == 3) {
            for (const auto& t : trips) {
                std::cout << "[" << t.getTripId() << "] " << t.getStartLocation()
                          << " -> " << t.getDestination() << " (" << t.getDistanceKm()
                          << " km) | Est. Cost: PKR " << t.calculateEstimatedTripCost()
                          << " | Status: " << t.getTripStatus() << "\n";
            }
        } else if (choice == 4) {
            for (const auto& m : maintenanceRecords) {
                std::cout << "[" << m.getRecordId() << "] " << m.getVehicleName()
                          << " - " << m.getMaintenanceType() << " (PKR " << m.getCost() << ")\n";
            }
        }
    }
}
