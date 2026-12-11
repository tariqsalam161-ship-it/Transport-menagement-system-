#ifndef TRANSPORT_MANAGEMENT_SYSTEM_H
#define TRANSPORT_MANAGEMENT_SYSTEM_H

#include "Admin.h"
#include "Challan.h"
#include "Driver.h"
#include "Maintenance.h"
#include "Trip.h"
#include "Vehicle.h"
#include <memory>
#include <string>
#include <vector>

class TransportManagementSystem {
private:
    std::string dataDir;

    // Composition: TransportManagementSystem owns the lifetimes of these components
    std::vector<std::unique_ptr<Vehicle>> vehicles;
    std::vector<Driver> drivers;
    std::vector<Trip> trips;
    std::vector<Maintenance> maintenanceRecords;
    std::vector<Challan> challans;
    std::unique_ptr<Admin> adminAccount;

    int nextVehicleId;
    int nextDriverId;
    int nextTripId;
    int nextMaintenanceId;
    int nextChallanId;

    static std::string toLower(const std::string& s);
    static bool containsIgnoreCase(const std::string& haystack, const std::string& needle);

    std::unique_ptr<Vehicle> createVehicleInstance(
        int id, const std::string& type, const std::string& name, const std::string& model,
        const std::string& regNumber, const std::string& color, int year,
        const std::string& fuel, int capacity, const std::string& driver,
        const std::string& status, const std::string& purchaseDate,
        const std::string& specialty = "") const;

    void bindAggregations();

    void loadVehicles();
    void saveVehicles() const;
    void loadDrivers();
    void saveDrivers() const;
    void loadTrips();
    void saveTrips() const;
    void loadMaintenance();
    void saveMaintenance() const;
    void loadChallans();
    void saveChallans() const;
    void loadAdmin();
    void saveAdmin() const;

public:
    explicit TransportManagementSystem(const std::string& dataDirectory = "data");
    ~TransportManagementSystem();

    void loadAll();
    void saveAll() const;

    // Function Overloading for lookup & search
    Vehicle* findVehicle(int id) const;
    Vehicle* findVehicle(const std::string& regNumber) const;
    Vehicle* findVehicleByNameOrReg(const std::string& key) const;
    Driver* findDriver(int id) const;
    Driver* findDriver(const std::string& fullName) const;

    std::vector<Vehicle*> searchVehicles(const std::string& query) const;
    std::vector<Vehicle*> searchVehicles(const std::string& query,
                                         const std::string& typeFilter,
                                         const std::string& statusFilter) const;
    std::vector<Driver*> searchDrivers(const std::string& query) const;

    bool isDuplicateRegistration(const std::string& regNumber, int excludeId = -1) const;
    bool isDuplicateLicense(const std::string& licenseNumber, int excludeId = -1) const;

    // CRUD Operations
    const Vehicle* addVehicle(const std::string& type, const std::string& name, const std::string& model,
                              const std::string& regNumber, const std::string& color, int year,
                              const std::string& fuel, int capacity, const std::string& driver,
                              const std::string& status, const std::string& purchaseDate,
                              const std::string& specialty = "");
    const Vehicle* updateVehicle(int id, const std::string& type, const std::string& name, const std::string& model,
                                 const std::string& regNumber, const std::string& color, int year,
                                 const std::string& fuel, int capacity, const std::string& driver,
                                 const std::string& status, const std::string& purchaseDate,
                                 const std::string& specialty = "");
    void deleteVehicle(int id);

    const Driver& addDriver(const std::string& fullName, const std::string& phone,
                            const std::string& licenseNumber, const std::string& expiryDate,
                            const std::string& address, const std::string& assignedVehicle);
    const Driver& updateDriver(int id, const std::string& fullName, const std::string& phone,
                               const std::string& licenseNumber, const std::string& expiryDate,
                               const std::string& address, const std::string& assignedVehicle);
    void deleteDriver(int id);

    const Trip& addTrip(const std::string& vehicleName, const std::string& driverName,
                        const std::string& startLoc, const std::string& dest,
                        const std::string& depDate, const std::string& retDate,
                        double distance, const std::string& status);
    const Trip& updateTrip(int id, const std::string& vehicleName, const std::string& driverName,
                           const std::string& startLoc, const std::string& dest,
                           const std::string& depDate, const std::string& retDate,
                           double distance, const std::string& status);
    void deleteTrip(int id);

    const Maintenance& addMaintenance(const std::string& vehicleName, const std::string& type,
                                      const std::string& date, const std::string& desc,
                                      double cost, const std::string& nextDate);
    void deleteMaintenance(int id);

    const Challan& addChallan(const std::string& issueDate, const std::string& vehicleName,
                              const std::string& driverName, const std::string& consignor,
                              const std::string& consignee, const std::string& origin,
                              const std::string& destination, const std::string& cargoDescription,
                              int wheelCount, double distanceKm, double loadTons,
                              const std::string& status);
    const Challan& updateChallanStatus(int id, const std::string& status);
    void deleteChallan(int id);

    // JSON Bridge & Console CLI
    std::string executeJsonCommand(const std::string& requestJson);
    void runConsoleMenu();
};

#endif
