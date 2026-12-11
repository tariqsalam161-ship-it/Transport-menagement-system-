#ifndef TRIP_H
#define TRIP_H

#include <string>

class Vehicle; // Forward declarations for Aggregation
class Driver;

class Trip {
private:
    int tripId;
    std::string vehicleName;
    std::string driverName;
    std::string startLocation;
    std::string destination;
    std::string departureDate;
    std::string returnDate;
    double distanceKm;
    std::string tripStatus; // Scheduled, In Progress, Completed, Cancelled

    // Aggregation: non-owning pointers to independently existing Vehicle and Driver
    Vehicle* vehicleRef;
    Driver* driverRef;

public:
    Trip();
    Trip(int id, const std::string& vehicle, const std::string& driver,
         const std::string& startLoc, const std::string& dest,
         const std::string& depDate, const std::string& retDate,
         double distance, const std::string& status);
    ~Trip();

    int getTripId() const;
    std::string getVehicleName() const;
    std::string getDriverName() const;
    std::string getStartLocation() const;
    std::string getDestination() const;
    std::string getDepartureDate() const;
    std::string getReturnDate() const;
    double getDistanceKm() const;
    std::string getTripStatus() const;
    Vehicle* getVehicleRef() const;
    Driver* getDriverRef() const;

    void setTripId(int id);
    void setVehicleName(const std::string& vehicle);
    void setDriverName(const std::string& driver);
    void setStartLocation(const std::string& startLoc);
    void setDestination(const std::string& dest);
    void setDepartureDate(const std::string& depDate);
    void setReturnDate(const std::string& retDate);
    void setDistanceKm(double distance);
    void setTripStatus(const std::string& status);
    void bindEntities(Vehicle* vehicle, Driver* driver);

    double calculateEstimatedTripCost() const;
    std::string serialize() const;
    std::string toJson() const;
};

#endif
