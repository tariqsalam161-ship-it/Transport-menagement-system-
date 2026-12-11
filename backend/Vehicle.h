#ifndef VEHICLE_H
#define VEHICLE_H

#include <iostream>
#include <string>

class Vehicle {
protected:
    int vehicleId;
    std::string vehicleName;
    std::string vehicleModel;
    std::string registrationNumber;
    std::string color;
    int manufacturingYear;
    std::string fuelType;
    int seatingCapacity;
    std::string driverName;
    std::string status; // Available, In Use, Under Maintenance
    std::string purchaseDate;

public:
    Vehicle();
    Vehicle(int id, const std::string& name, const std::string& model,
            const std::string& regNumber, const std::string& color,
            int year, const std::string& fuel, int capacity,
            const std::string& driver, const std::string& status,
            const std::string& purchaseDate);
    virtual ~Vehicle();

    // Encapsulation: Getters
    int getVehicleId() const;
    std::string getVehicleName() const;
    std::string getVehicleModel() const;
    std::string getRegistrationNumber() const;
    std::string getColor() const;
    int getManufacturingYear() const;
    std::string getFuelType() const;
    int getSeatingCapacity() const;
    std::string getDriverName() const;
    std::string getStatus() const;
    std::string getPurchaseDate() const;

    // Encapsulation: Setters with validation
    void setVehicleId(int id);
    void setVehicleName(const std::string& name);
    void setVehicleModel(const std::string& model);
    void setRegistrationNumber(const std::string& regNumber);
    void setColor(const std::string& color);
    void setManufacturingYear(int year);
    void setFuelType(const std::string& fuel);
    void setSeatingCapacity(int capacity);
    void setDriverName(const std::string& driver);
    void setStatus(const std::string& status);
    void setPurchaseDate(const std::string& purchaseDate);

    // Polymorphism: Virtual methods overridden by Car, Bus, Truck
    virtual std::string getVehicleType() const = 0;
    virtual double calculateOperationalRatePerKm() const = 0;
    virtual std::string getOperationalProfile() const = 0;
    virtual std::string serialize() const;
    virtual std::string toJson() const;
    virtual void displaySummary(std::ostream& os) const;
};

class Car : public Vehicle {
private:
    std::string bodyStyle;

public:
    Car();
    Car(int id, const std::string& name, const std::string& model,
        const std::string& regNumber, const std::string& color,
        int year, const std::string& fuel, int capacity,
        const std::string& driver, const std::string& status,
        const std::string& purchaseDate, const std::string& bodyStyle = "Sedan");
    ~Car() override;

    std::string getBodyStyle() const;
    void setBodyStyle(const std::string& style);

    std::string getVehicleType() const override;
    double calculateOperationalRatePerKm() const override;
    std::string getOperationalProfile() const override;
    std::string serialize() const override;
    std::string toJson() const override;
};

class Bus : public Vehicle {
private:
    std::string routeClass;

public:
    Bus();
    Bus(int id, const std::string& name, const std::string& model,
        const std::string& regNumber, const std::string& color,
        int year, const std::string& fuel, int capacity,
        const std::string& driver, const std::string& status,
        const std::string& purchaseDate, const std::string& routeClass = "Intercity Coach");
    ~Bus() override;

    std::string getRouteClass() const;
    void setRouteClass(const std::string& routeClass);

    std::string getVehicleType() const override;
    double calculateOperationalRatePerKm() const override;
    std::string getOperationalProfile() const override;
    std::string serialize() const override;
    std::string toJson() const override;
};

class Truck : public Vehicle {
private:
    double payloadCapacityTons;

public:
    Truck();
    Truck(int id, const std::string& name, const std::string& model,
          const std::string& regNumber, const std::string& color,
          int year, const std::string& fuel, int capacity,
          const std::string& driver, const std::string& status,
          const std::string& purchaseDate, double payloadCapacityTons = 18.0);
    ~Truck() override;

    double getPayloadCapacityTons() const;
    void setPayloadCapacityTons(double tons);

    std::string getVehicleType() const override;
    double calculateOperationalRatePerKm() const override;
    std::string getOperationalProfile() const override;
    std::string serialize() const override;
    std::string toJson() const override;
};

#endif
