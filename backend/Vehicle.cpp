#include "Vehicle.h"
#include "JsonUtil.h"
#include <iomanip>
#include <sstream>
#include <stdexcept>

Vehicle::Vehicle()
    : vehicleId(0), manufacturingYear(2024), seatingCapacity(4), status("Available") {}

Vehicle::Vehicle(int id, const std::string& name, const std::string& model,
                 const std::string& regNumber, const std::string& color,
                 int year, const std::string& fuel, int capacity,
                 const std::string& driver, const std::string& status,
                 const std::string& purchaseDate)
    : vehicleId(id), vehicleName(name), vehicleModel(model),
      registrationNumber(regNumber), color(color), manufacturingYear(year),
      fuelType(fuel), seatingCapacity(capacity), driverName(driver),
      status(status), purchaseDate(purchaseDate) {
    setVehicleName(name);
    setRegistrationNumber(regNumber);
    setManufacturingYear(year);
    setSeatingCapacity(capacity);
    setStatus(status);
}

Vehicle::~Vehicle() = default;

int Vehicle::getVehicleId() const { return vehicleId; }
std::string Vehicle::getVehicleName() const { return vehicleName; }
std::string Vehicle::getVehicleModel() const { return vehicleModel; }
std::string Vehicle::getRegistrationNumber() const { return registrationNumber; }
std::string Vehicle::getColor() const { return color; }
int Vehicle::getManufacturingYear() const { return manufacturingYear; }
std::string Vehicle::getFuelType() const { return fuelType; }
int Vehicle::getSeatingCapacity() const { return seatingCapacity; }
std::string Vehicle::getDriverName() const { return driverName; }
std::string Vehicle::getStatus() const { return status; }
std::string Vehicle::getPurchaseDate() const { return purchaseDate; }

void Vehicle::setVehicleId(int id) { vehicleId = id; }

void Vehicle::setVehicleName(const std::string& name) {
    if (name.empty()) throw std::invalid_argument("Vehicle name cannot be empty.");
    vehicleName = name;
}

void Vehicle::setVehicleModel(const std::string& model) {
    if (model.empty()) throw std::invalid_argument("Vehicle model cannot be empty.");
    vehicleModel = model;
}

void Vehicle::setRegistrationNumber(const std::string& regNumber) {
    if (regNumber.empty()) throw std::invalid_argument("Registration number cannot be empty.");
    registrationNumber = regNumber;
}

void Vehicle::setColor(const std::string& c) { color = c; }

void Vehicle::setManufacturingYear(int year) {
    if (year < 1980 || year > 2030) throw std::invalid_argument("Manufacturing year must be between 1980 and 2030.");
    manufacturingYear = year;
}

void Vehicle::setFuelType(const std::string& fuel) { fuelType = fuel; }

void Vehicle::setSeatingCapacity(int capacity) {
    if (capacity < 1 || capacity > 120) throw std::invalid_argument("Seating capacity must be between 1 and 120.");
    seatingCapacity = capacity;
}

void Vehicle::setDriverName(const std::string& driver) { driverName = driver; }

void Vehicle::setStatus(const std::string& s) {
    if (s != "Available" && s != "In Use" && s != "Under Maintenance") {
        throw std::invalid_argument("Invalid vehicle status.");
    }
    status = s;
}

void Vehicle::setPurchaseDate(const std::string& date) { purchaseDate = date; }

std::string Vehicle::serialize() const {
    std::ostringstream ss;
    ss << vehicleId << "|"
       << JsonUtil::escapePipe(getVehicleType()) << "|"
       << JsonUtil::escapePipe(vehicleName) << "|"
       << JsonUtil::escapePipe(vehicleModel) << "|"
       << JsonUtil::escapePipe(registrationNumber) << "|"
       << JsonUtil::escapePipe(color) << "|"
       << manufacturingYear << "|"
       << JsonUtil::escapePipe(fuelType) << "|"
       << seatingCapacity << "|"
       << JsonUtil::escapePipe(driverName) << "|"
       << JsonUtil::escapePipe(status) << "|"
       << JsonUtil::escapePipe(purchaseDate);
    return ss.str();
}

std::string Vehicle::toJson() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << "{"
       << "\"vehicleId\":" << vehicleId << ","
       << "\"vehicleName\":" << JsonUtil::quote(vehicleName) << ","
       << "\"vehicleModel\":" << JsonUtil::quote(vehicleModel) << ","
       << "\"registrationNumber\":" << JsonUtil::quote(registrationNumber) << ","
       << "\"vehicleType\":" << JsonUtil::quote(getVehicleType()) << ","
       << "\"color\":" << JsonUtil::quote(color) << ","
       << "\"manufacturingYear\":" << manufacturingYear << ","
       << "\"fuelType\":" << JsonUtil::quote(fuelType) << ","
       << "\"seatingCapacity\":" << seatingCapacity << ","
       << "\"driverName\":" << JsonUtil::quote(driverName) << ","
       << "\"status\":" << JsonUtil::quote(status) << ","
       << "\"purchaseDate\":" << JsonUtil::quote(purchaseDate) << ","
       << "\"ratePerKm\":" << calculateOperationalRatePerKm() << ","
       << "\"operationalProfile\":" << JsonUtil::quote(getOperationalProfile())
       << "}";
    return ss.str();
}

void Vehicle::displaySummary(std::ostream& os) const {
    os << "[" << getVehicleType() << " #" << vehicleId << "] "
       << vehicleName << " (" << vehicleModel << ") - Reg: " << registrationNumber
       << " | Status: " << status << " | Rate: PKR " << std::fixed << std::setprecision(2)
       << calculateOperationalRatePerKm() << "/km\n";
}

// ---------------- Car ----------------
Car::Car() : Vehicle(), bodyStyle("Executive Sedan") {}

Car::Car(int id, const std::string& name, const std::string& model,
         const std::string& regNumber, const std::string& color,
         int year, const std::string& fuel, int capacity,
         const std::string& driver, const std::string& status,
         const std::string& purchaseDate, const std::string& style)
    : Vehicle(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate),
      bodyStyle(style.empty() ? "Executive Sedan" : style) {}

Car::~Car() = default;

std::string Car::getBodyStyle() const { return bodyStyle; }
void Car::setBodyStyle(const std::string& style) { bodyStyle = style; }

std::string Car::getVehicleType() const { return "Car"; }

double Car::calculateOperationalRatePerKm() const {
    return (fuelType == "Electric") ? 0.32 : 0.48;
}

std::string Car::getOperationalProfile() const {
    return "Light Passenger Dispatch (" + bodyStyle + ")";
}

std::string Car::serialize() const {
    return Vehicle::serialize() + "|" + JsonUtil::escapePipe(bodyStyle);
}

std::string Car::toJson() const {
    std::string base = Vehicle::toJson();
    base.pop_back();
    return base + ",\"specialtyDetail\":" + JsonUtil::quote(bodyStyle) + "}";
}

// ---------------- Bus ----------------
Bus::Bus() : Vehicle(), routeClass("Intercity Coach") {}

Bus::Bus(int id, const std::string& name, const std::string& model,
         const std::string& regNumber, const std::string& color,
         int year, const std::string& fuel, int capacity,
         const std::string& driver, const std::string& status,
         const std::string& purchaseDate, const std::string& route)
    : Vehicle(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate),
      routeClass(route.empty() ? "Intercity Coach" : route) {}

Bus::~Bus() = default;

std::string Bus::getRouteClass() const { return routeClass; }
void Bus::setRouteClass(const std::string& route) { routeClass = route; }

std::string Bus::getVehicleType() const { return "Bus"; }

double Bus::calculateOperationalRatePerKm() const {
    return (fuelType == "Electric") ? 0.85 : 1.25;
}

std::string Bus::getOperationalProfile() const {
    return "Mass Transit Shuttle (" + routeClass + ")";
}

std::string Bus::serialize() const {
    return Vehicle::serialize() + "|" + JsonUtil::escapePipe(routeClass);
}

std::string Bus::toJson() const {
    std::string base = Vehicle::toJson();
    base.pop_back();
    return base + ",\"specialtyDetail\":" + JsonUtil::quote(routeClass) + "}";
}

// ---------------- Truck ----------------
Truck::Truck() : Vehicle(), payloadCapacityTons(18.0) {}

Truck::Truck(int id, const std::string& name, const std::string& model,
             const std::string& regNumber, const std::string& color,
             int year, const std::string& fuel, int capacity,
             const std::string& driver, const std::string& status,
             const std::string& purchaseDate, double tons)
    : Vehicle(id, name, model, regNumber, color, year, fuel, capacity, driver, status, purchaseDate),
      payloadCapacityTons(tons > 0 ? tons : 18.0) {}

Truck::~Truck() = default;

double Truck::getPayloadCapacityTons() const { return payloadCapacityTons; }
void Truck::setPayloadCapacityTons(double tons) { payloadCapacityTons = tons; }

std::string Truck::getVehicleType() const { return "Truck"; }

double Truck::calculateOperationalRatePerKm() const {
    return 1.65 + (payloadCapacityTons * 0.03);
}

std::string Truck::getOperationalProfile() const {
    std::ostringstream ss;
    ss << "Heavy Freight Hauler (" << std::fixed << std::setprecision(1) << payloadCapacityTons << "t Payload)";
    return ss.str();
}

std::string Truck::serialize() const {
    std::ostringstream ss;
    ss << Vehicle::serialize() << "|" << std::fixed << std::setprecision(1) << payloadCapacityTons;
    return ss.str();
}

std::string Truck::toJson() const {
    std::string base = Vehicle::toJson();
    base.pop_back();
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(1) << payloadCapacityTons << " Tons";
    return base + ",\"specialtyDetail\":" + JsonUtil::quote(ss.str()) + "}";
}
