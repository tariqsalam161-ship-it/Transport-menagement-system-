CXX := g++
CXXFLAGS := -std=c++17 -O2 -Wall -Wextra -Ibackend
TARGET := backend/tms_engine
SRCS := backend/main.cpp backend/Vehicle.cpp backend/Driver.cpp backend/Trip.cpp backend/Maintenance.cpp backend/Challan.cpp backend/Admin.cpp backend/TransportManagementSystem.cpp

all: $(TARGET)

$(TARGET): $(SRCS)
	$(CXX) $(CXXFLAGS) $(SRCS) -o $(TARGET)

clean:
	rm -f $(TARGET)
