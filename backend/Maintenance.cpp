#include "Maintenance.h"
#include "JsonUtil.h"
#include "Vehicle.h"
#include <iomanip>
#include <sstream>
#include <stdexcept>

Maintenance::Maintenance() : recordId(0), cost(0.0), vehicleRef(nullptr) {}

Maintenance::Maintenance(int id, const std::string& vehicle, const std::string& type,
                         const std::string& date, const std::string& desc,
                         double c, const std::string& nextDate)
    : recordId(id), vehicleName(vehicle), maintenanceType(type),
      maintenanceDate(date), description(desc), cost(c),
      nextServiceDate(nextDate), vehicleRef(nullptr) {
    setVehicleName(vehicle);
    setMaintenanceType(type);
    setCost(c);
}

Maintenance::~Maintenance() = default;

int Maintenance::getRecordId() const { return recordId; }
std::string Maintenance::getVehicleName() const { return vehicleName; }
std::string Maintenance::getMaintenanceType() const { return maintenanceType; }
std::string Maintenance::getMaintenanceDate() const { return maintenanceDate; }
std::string Maintenance::getDescription() const { return description; }
double Maintenance::getCost() const { return cost; }
std::string Maintenance::getNextServiceDate() const { return nextServiceDate; }
Vehicle* Maintenance::getVehicleRef() const { return vehicleRef; }

void Maintenance::setRecordId(int id) { recordId = id; }

void Maintenance::setVehicleName(const std::string& vehicle) {
    if (vehicle.empty()) throw std::invalid_argument("Vehicle selection is required.");
    vehicleName = vehicle;
}

void Maintenance::setMaintenanceType(const std::string& type) {
    if (type.empty()) throw std::invalid_argument("Maintenance type is required.");
    maintenanceType = type;
}

void Maintenance::setMaintenanceDate(const std::string& date) { maintenanceDate = date; }
void Maintenance::setDescription(const std::string& desc) { description = desc; }

void Maintenance::setCost(double c) {
    if (c < 0) throw std::invalid_argument("Maintenance cost cannot be negative.");
    cost = c;
}

void Maintenance::setNextServiceDate(const std::string& nextDate) { nextServiceDate = nextDate; }
void Maintenance::bindVehicle(Vehicle* vehicle) { vehicleRef = vehicle; }

std::string Maintenance::serialize() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << recordId << "|"
       << JsonUtil::escapePipe(vehicleName) << "|"
       << JsonUtil::escapePipe(maintenanceType) << "|"
       << JsonUtil::escapePipe(maintenanceDate) << "|"
       << JsonUtil::escapePipe(description) << "|"
       << cost << "|"
       << JsonUtil::escapePipe(nextServiceDate);
    return ss.str();
}

std::string Maintenance::toJson() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << "{"
       << "\"recordId\":" << recordId << ","
       << "\"vehicle\":" << JsonUtil::quote(vehicleName) << ","
       << "\"maintenanceType\":" << JsonUtil::quote(maintenanceType) << ","
       << "\"maintenanceDate\":" << JsonUtil::quote(maintenanceDate) << ","
       << "\"description\":" << JsonUtil::quote(description) << ","
       << "\"cost\":" << cost << ","
       << "\"nextServiceDate\":" << JsonUtil::quote(nextServiceDate)
       << "}";
    return ss.str();
}
