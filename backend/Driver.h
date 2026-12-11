#ifndef DRIVER_H
#define DRIVER_H

#include <string>

class Vehicle; // Forward declaration for Aggregation

class Driver {
private:
    int driverId;
    std::string fullName;
    std::string phoneNumber;
    std::string licenseNumber;
    std::string licenseExpiryDate;
    std::string address;
    std::string assignedVehicle;
    Vehicle* linkedVehicle; // Aggregation: non-owning pointer to independently managed Vehicle

public:
    Driver();
    Driver(int id, const std::string& name, const std::string& phone,
           const std::string& license, const std::string& expiry,
           const std::string& address, const std::string& assignedVehicle);
    ~Driver();

    int getDriverId() const;
    std::string getFullName() const;
    std::string getPhoneNumber() const;
    std::string getLicenseNumber() const;
    std::string getLicenseExpiryDate() const;
    std::string getAddress() const;
    std::string getAssignedVehicle() const;
    Vehicle* getLinkedVehicle() const;

    void setDriverId(int id);
    void setFullName(const std::string& name);
    void setPhoneNumber(const std::string& phone);
    void setLicenseNumber(const std::string& license);
    void setLicenseExpiryDate(const std::string& expiry);
    void setAddress(const std::string& addr);
    void setAssignedVehicle(const std::string& vehicle);
    void linkVehicle(Vehicle* vehicle);

    std::string serialize() const;
    std::string toJson() const;
};

#endif
