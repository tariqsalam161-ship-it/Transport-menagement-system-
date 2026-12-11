#include "Challan.h"
#include "JsonUtil.h"
#include <iomanip>
#include <sstream>
#include <stdexcept>

Challan::Challan()
    : challanId(0), wheelCount(4), distanceKm(0.0), loadTons(0.0),
      distanceCharge(0.0), loadCharge(0.0), wheelerSurcharge(0.0),
      totalAmount(0.0), status("Pending") {}

Challan::Challan(int id, const std::string& chNumber, const std::string& date,
                 const std::string& vehicle, const std::string& driver,
                 const std::string& sender, const std::string& receiver,
                 const std::string& origin, const std::string& dest,
                 const std::string& cargo, int wheels, double distance,
                 double load, const std::string& st)
    : challanId(id), challanNumber(chNumber), issueDate(date),
      vehicleName(vehicle), driverName(driver), consignor(sender),
      consignee(receiver), startLocation(origin), destination(dest),
      cargoDescription(cargo), wheelCount(wheels), distanceKm(distance),
      loadTons(load), distanceCharge(0.0), loadCharge(0.0),
      wheelerSurcharge(0.0), totalAmount(0.0), status(st) {
    if (wheelCount < 4) throw std::invalid_argument("Wheel count must be at least 4.");
    if (distanceKm <= 0.0) throw std::invalid_argument("Distance must be greater than zero.");
    if (loadTons <= 0.0) throw std::invalid_argument("Load weight must be greater than zero.");
    recalculateBill();
}

Challan::~Challan() = default;

double Challan::getWheelerRatePerKm(int wheels) {
    if (wheels <= 4) return 65.0;
    if (wheels <= 6) return 115.0;
    if (wheels <= 10) return 185.0;
    if (wheels <= 14) return 265.0;
    if (wheels <= 18) return 360.0;
    return 480.0; // 22-Wheeler and heavy multi-axle trailers
}

double Challan::getLoadRatePerTonKm(int wheels) {
    if (wheels <= 4) return 18.0;
    if (wheels <= 6) return 28.0;
    if (wheels <= 10) return 42.0;
    if (wheels <= 14) return 58.0;
    if (wheels <= 18) return 78.0;
    return 105.0;
}

double Challan::getBaseWheelerSurcharge(int wheels) {
    if (wheels <= 4) return 1500.0;
    if (wheels <= 6) return 4000.0;
    if (wheels <= 10) return 8500.0;
    if (wheels <= 14) return 15000.0;
    if (wheels <= 18) return 24000.0;
    return 36000.0;
}

void Challan::recalculateBill() {
    double ratePerKm = getWheelerRatePerKm(wheelCount);
    double loadRate = getLoadRatePerTonKm(wheelCount);
    wheelerSurcharge = getBaseWheelerSurcharge(wheelCount);
    distanceCharge = distanceKm * ratePerKm;
    loadCharge = loadTons * distanceKm * loadRate;
    totalAmount = distanceCharge + loadCharge + wheelerSurcharge;
}

int Challan::getChallanId() const { return challanId; }
std::string Challan::getChallanNumber() const { return challanNumber; }
std::string Challan::getIssueDate() const { return issueDate; }
std::string Challan::getVehicleName() const { return vehicleName; }
std::string Challan::getDriverName() const { return driverName; }
std::string Challan::getConsignor() const { return consignor; }
std::string Challan::getConsignee() const { return consignee; }
std::string Challan::getStartLocation() const { return startLocation; }
std::string Challan::getDestination() const { return destination; }
std::string Challan::getCargoDescription() const { return cargoDescription; }
int Challan::getWheelCount() const { return wheelCount; }
double Challan::getDistanceKm() const { return distanceKm; }
double Challan::getLoadTons() const { return loadTons; }
double Challan::getDistanceCharge() const { return distanceCharge; }
double Challan::getLoadCharge() const { return loadCharge; }
double Challan::getWheelerSurcharge() const { return wheelerSurcharge; }
double Challan::getTotalAmount() const { return totalAmount; }
std::string Challan::getStatus() const { return status; }

void Challan::setStatus(const std::string& st) {
    if (st != "Pending" && st != "Paid" && st != "Cancelled") {
        throw std::invalid_argument("Challan status must be Pending, Paid, or Cancelled.");
    }
    status = st;
}

std::string Challan::serialize() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << challanId << "|"
       << JsonUtil::escapePipe(challanNumber) << "|"
       << JsonUtil::escapePipe(issueDate) << "|"
       << JsonUtil::escapePipe(vehicleName) << "|"
       << JsonUtil::escapePipe(driverName) << "|"
       << JsonUtil::escapePipe(consignor) << "|"
       << JsonUtil::escapePipe(consignee) << "|"
       << JsonUtil::escapePipe(startLocation) << "|"
       << JsonUtil::escapePipe(destination) << "|"
       << JsonUtil::escapePipe(cargoDescription) << "|"
       << wheelCount << "|"
       << distanceKm << "|"
       << loadTons << "|"
       << JsonUtil::escapePipe(status);
    return ss.str();
}

std::string Challan::toJson() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << "{"
       << "\"challanId\":" << challanId << ","
       << "\"challanNumber\":" << JsonUtil::quote(challanNumber) << ","
       << "\"issueDate\":" << JsonUtil::quote(issueDate) << ","
       << "\"vehicleName\":" << JsonUtil::quote(vehicleName) << ","
       << "\"driverName\":" << JsonUtil::quote(driverName) << ","
       << "\"consignor\":" << JsonUtil::quote(consignor) << ","
       << "\"consignee\":" << JsonUtil::quote(consignee) << ","
       << "\"startLocation\":" << JsonUtil::quote(startLocation) << ","
       << "\"destination\":" << JsonUtil::quote(destination) << ","
       << "\"cargoDescription\":" << JsonUtil::quote(cargoDescription) << ","
       << "\"wheelCount\":" << wheelCount << ","
       << "\"distanceKm\":" << distanceKm << ","
       << "\"loadTons\":" << loadTons << ","
       << "\"ratePerKm\":" << getWheelerRatePerKm(wheelCount) << ","
       << "\"loadRatePerTonKm\":" << getLoadRatePerTonKm(wheelCount) << ","
       << "\"distanceCharge\":" << distanceCharge << ","
       << "\"loadCharge\":" << loadCharge << ","
       << "\"wheelerSurcharge\":" << wheelerSurcharge << ","
       << "\"totalAmount\":" << totalAmount << ","
       << "\"status\":" << JsonUtil::quote(status)
       << "}";
    return ss.str();
}
