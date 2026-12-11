#include "TransportManagementSystem.h"
#include <iostream>
#include <sstream>
#include <string>

int main(int argc, char* argv[]) {
    std::string dataDir = "data";
    bool apiMode = false;

    for (int i = 1; i < argc; ++i) {
        std::string arg = argv[i];
        if (arg == "--api") {
            apiMode = true;
        } else if (arg == "--data-dir" && i + 1 < argc) {
            dataDir = argv[++i];
        }
    }

    TransportManagementSystem system(dataDir);

    if (apiMode) {
        std::ostringstream buffer;
        buffer << std::cin.rdbuf();
        std::string requestJson = buffer.str();
        std::cout << system.executeJsonCommand(requestJson) << std::endl;
        return 0;
    }

    system.runConsoleMenu();
    return 0;
}
