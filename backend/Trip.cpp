#include "Trip.h"
#include "Driver.h"
#include "JsonUtil.h"
#include "Vehicle.h"
#include <iomanip>
#include <sstream>
#include <stdexcept>

Trip::Trip() : tripId(0), distanceKm(0.0), tripStatus("Scheduled"), vehicleRef(nullptr), driverRef(nullptr) {}

Trip::Trip(int id, const std::string& vehicle, const std::string& driver,
           const std::string& startLoc, const std::string& dest,
           const std::string& depDate, const std::string& retDate,
           double distance, const std::string& status)
    : tripId(id), vehicleName(vehicle), driverName(driver),
      startLocation(startLoc), destination(dest),
      departureDate(depDate), returnDate(retDate),
      distanceKm(distance), tripStatus(status),
      vehicleRef(nullptr), driverRef(nullptr) {
    setVehicleName(vehicle);
    setDriverName(driver);
    setStartLocation(startLoc);
    setDestination(dest);
    setDistanceKm(distance);
    setTripStatus(status);
}

Trip::~Trip() = default;

int Trip::getTripId() const { return tripId; }
std::string Trip::getVehicleName() const { return vehicleName; }
std::string Trip::getDriverName() const { return driverName; }
std::string Trip::getStartLocation() const { return startLocation; }
std::string Trip::getDestination() const { return destination; }
std::string Trip::getDepartureDate() const { return departureDate; }
std::string Trip::getReturnDate() const { return returnDate; }
double Trip::getDistanceKm() const { return distanceKm; }
std::string Trip::getTripStatus() const { return tripStatus; }
Vehicle* Trip::getVehicleRef() const { return vehicleRef; }
Driver* Trip::getDriverRef() const { return driverRef; }

void Trip::setTripId(int id) { tripId = id; }

void Trip::setVehicleName(const std::string& vehicle) {
    if (vehicle.empty()) throw std::invalid_argument("Vehicle selection is required for trip.");
    vehicleName = vehicle;
}

void Trip::setDriverName(const std::string& driver) {
    if (driver.empty()) throw std::invalid_argument("Driver selection is required for trip.");
    driverName = driver;
}

void Trip::setStartLocation(const std::string& startLoc) {
    if (startLoc.empty()) throw std::invalid_argument("Starting location cannot be empty.");
    startLocation = startLoc;
}

void Trip::setDestination(const std::string& dest) {
    if (dest.empty()) throw std::invalid_argument("Destination cannot be empty.");
    destination = dest;
}

void Trip::setDepartureDate(const std::string& depDate) { departureDate = depDate; }
void Trip::setReturnDate(const std::string& retDate) { returnDate = retDate; }

void Trip::setDistanceKm(double distance) {
    if (distance <= 0) throw std::invalid_argument("Distance must be greater than zero.");
    distanceKm = distance;
}

void Trip::setTripStatus(const std::string& status) {
    if (status != "Scheduled" && status != "In Progress" && status != "Completed" && status != "Cancelled") {
        throw std::invalid_argument("Invalid trip status.");
    }
    tripStatus = status;
}

void Trip::bindEntities(Vehicle* vehicle, Driver* driver) {
    vehicleRef = vehicle;
    driverRef = driver;
}

double Trip::calculateEstimatedTripCost() const {
    if (vehicleRef != nullptr) {
        return distanceKm * vehicleRef->calculateOperationalRatePerKm();
    }
    return distanceKm * 0.85;
}

std::string Trip::serialize() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(1);
    ss << tripId << "|"
       << JsonUtil::escapePipe(vehicleName) << "|"
       << JsonUtil::escapePipe(driverName) << "|"
       << JsonUtil::escapePipe(startLocation) << "|"
       << JsonUtil::escapePipe(destination) << "|"
       << JsonUtil::escapePipe(departureDate) << "|"
       << JsonUtil::escapePipe(returnDate) << "|"
       << distanceKm << "|"
       << JsonUtil::escapePipe(tripStatus);
    return ss.str();
}

std::string Trip::toJson() const {
    std::ostringstream ss;
    ss << std::fixed << std::setprecision(2);
    ss << "{"
       << "\"tripId\":" << tripId << ","
       << "\"vehicle\":" << JsonUtil::quote(vehicleName) << ","
       << "\"driver\":" << JsonUtil::quote(driverName) << ","
       << "\"startLocation\":" << JsonUtil::quote(startLocation) << ","
       << "\"destination\":" << JsonUtil::quote(destination) << ","
       << "\"departureDate\":" << JsonUtil::quote(departureDate) << ","
       << "\"returnDate\":" << JsonUtil::quote(returnDate) << ","
       << "\"distance\":" << distanceKm << ","
       << "\"status\":" << JsonUtil::quote(tripStatus) << ","
       << "\"estimatedCost\":" << calculateEstimatedTripCost() << ","
       << "\"vehicleType\":" << JsonUtil::quote(vehicleRef ? vehicleRef->getVehicleType() : "Standard")
       << "}";
    return ss.str();
}
