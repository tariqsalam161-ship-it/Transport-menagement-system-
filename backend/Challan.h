#ifndef CHALLAN_H
#define CHALLAN_H

#include <string>

class Challan {
private:
    int challanId;
    std::string challanNumber;
    std::string issueDate;
    std::string vehicleName;
    std::string driverName;
    std::string consignor;
    std::string consignee;
    std::string startLocation;
    std::string destination;
    std::string cargoDescription;
    int wheelCount;       // 4, 6, 10, 14, 18, 22
    double distanceKm;
    double loadTons;
    double distanceCharge;
    double loadCharge;
    double wheelerSurcharge;
    double totalAmount;
    std::string status;   // Pending, Paid, Cancelled

public:
    Challan();
    Challan(int id, const std::string& chNumber, const std::string& date,
            const std::string& vehicle, const std::string& driver,
            const std::string& sender, const std::string& receiver,
            const std::string& origin, const std::string& dest,
            const std::string& cargo, int wheels, double distance,
            double load, const std::string& st);
    ~Challan();

    int getChallanId() const;
    std::string getChallanNumber() const;
    std::string getIssueDate() const;
    std::string getVehicleName() const;
    std::string getDriverName() const;
    std::string getConsignor() const;
    std::string getConsignee() const;
    std::string getStartLocation() const;
    std::string getDestination() const;
    std::string getCargoDescription() const;
    int getWheelCount() const;
    double getDistanceKm() const;
    double getLoadTons() const;
    double getDistanceCharge() const;
    double getLoadCharge() const;
    double getWheelerSurcharge() const;
    double getTotalAmount() const;
    std::string getStatus() const;

    void setStatus(const std::string& st);

    static double getWheelerRatePerKm(int wheels);
    static double getLoadRatePerTonKm(int wheels);
    static double getBaseWheelerSurcharge(int wheels);
    void recalculateBill();

    std::string serialize() const;
    std::string toJson() const;
};

#endif
