#ifndef MAINTENANCE_H
#define MAINTENANCE_H

#include <string>

class Vehicle; // Aggregation forward declaration

class Maintenance {
private:
    int recordId;
    std::string vehicleName;
    std::string maintenanceType;
    std::string maintenanceDate;
    std::string description;
    double cost;
    std::string nextServiceDate;
    Vehicle* vehicleRef; // Aggregation

public:
    Maintenance();
    Maintenance(int id, const std::string& vehicle, const std::string& type,
                const std::string& date, const std::string& desc,
                double cost, const std::string& nextDate);
    ~Maintenance();

    int getRecordId() const;
    std::string getVehicleName() const;
    std::string getMaintenanceType() const;
    std::string getMaintenanceDate() const;
    std::string getDescription() const;
    double getCost() const;
    std::string getNextServiceDate() const;
    Vehicle* getVehicleRef() const;

    void setRecordId(int id);
    void setVehicleName(const std::string& vehicle);
    void setMaintenanceType(const std::string& type);
    void setMaintenanceDate(const std::string& date);
    void setDescription(const std::string& desc);
    void setCost(double cost);
    void setNextServiceDate(const std::string& nextDate);
    void bindVehicle(Vehicle* vehicle);

    std::string serialize() const;
    std::string toJson() const;
};

#endif
