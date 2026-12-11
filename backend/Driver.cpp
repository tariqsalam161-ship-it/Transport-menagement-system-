#include "Driver.h"
#include "JsonUtil.h"
#include "Vehicle.h"
#include <sstream>
#include <stdexcept>

Driver::Driver() : driverId(0), linkedVehicle(nullptr) {}

Driver::Driver(int id, const std::string& name, const std::string& phone,
               const std::string& license, const std::string& expiry,
               const std::string& address, const std::string& assignedVehicle)
    : driverId(id), fullName(name), phoneNumber(phone), licenseNumber(license),
      licenseExpiryDate(expiry), address(address), assignedVehicle(assignedVehicle),
      linkedVehicle(nullptr) {
    setFullName(name);
    setPhoneNumber(phone);
    setLicenseNumber(license);
}

Driver::~Driver() = default;

int Driver::getDriverId() const { return driverId; }
std::string Driver::getFullName() const { return fullName; }
std::string Driver::getPhoneNumber() const { return phoneNumber; }
std::string Driver::getLicenseNumber() const { return licenseNumber; }
std::string Driver::getLicenseExpiryDate() const { return licenseExpiryDate; }
std::string Driver::getAddress() const { return address; }
std::string Driver::getAssignedVehicle() const { return assignedVehicle; }
Vehicle* Driver::getLinkedVehicle() const { return linkedVehicle; }

void Driver::setDriverId(int id) { driverId = id; }

void Driver::setFullName(const std::string& name) {
    if (name.empty()) throw std::invalid_argument("Driver full name cannot be empty.");
    fullName = name;
}

void Driver::setPhoneNumber(const std::string& phone) {
    if (phone.empty()) throw std::invalid_argument("Phone number cannot be empty.");
    phoneNumber = phone;
}

void Driver::setLicenseNumber(const std::string& license) {
    if (license.empty()) throw std::invalid_argument("Driving license number cannot be empty.");
    licenseNumber = license;
}

void Driver::setLicenseExpiryDate(const std::string& expiry) { licenseExpiryDate = expiry; }
void Driver::setAddress(const std::string& addr) { address = addr; }
void Driver::setAssignedVehicle(const std::string& vehicle) { assignedVehicle = vehicle; }
void Driver::linkVehicle(Vehicle* vehicle) { linkedVehicle = vehicle; }

std::string Driver::serialize() const {
    std::ostringstream ss;
    ss << driverId << "|"
       << JsonUtil::escapePipe(fullName) << "|"
       << JsonUtil::escapePipe(phoneNumber) << "|"
       << JsonUtil::escapePipe(licenseNumber) << "|"
       << JsonUtil::escapePipe(licenseExpiryDate) << "|"
       << JsonUtil::escapePipe(address) << "|"
       << JsonUtil::escapePipe(assignedVehicle);
    return ss.str();
}

std::string Driver::toJson() const {
    std::ostringstream ss;
    ss << "{"
       << "\"driverId\":" << driverId << ","
       << "\"fullName\":" << JsonUtil::quote(fullName) << ","
       << "\"phoneNumber\":" << JsonUtil::quote(phoneNumber) << ","
       << "\"licenseNumber\":" << JsonUtil::quote(licenseNumber) << ","
       << "\"licenseExpiryDate\":" << JsonUtil::quote(licenseExpiryDate) << ","
       << "\"address\":" << JsonUtil::quote(address) << ","
       << "\"assignedVehicle\":" << JsonUtil::quote(assignedVehicle) << ","
       << "\"linkedVehicleReg\":" << JsonUtil::quote(linkedVehicle ? linkedVehicle->getRegistrationNumber() : "")
       << "}";
    return ss.str();
}
