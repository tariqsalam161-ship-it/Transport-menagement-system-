#ifndef ADMIN_H
#define ADMIN_H

#include <string>

class Admin {
private:
    std::string username;
    std::string fullName;
    std::string email;
    std::string role;
    std::string department;
    std::string salt;
    std::string passwordHash;

    static std::string sha256(const std::string& input);
    static std::string generateSalt();

public:
    Admin();
    Admin(const std::string& user, const std::string& name, const std::string& email,
          const std::string& role, const std::string& dept,
          const std::string& salt, const std::string& hash);
    ~Admin();

    std::string getUsername() const;
    std::string getFullName() const;
    std::string getEmail() const;
    std::string getRole() const;
    std::string getDepartment() const;

    void setUsername(const std::string& user);
    void setFullName(const std::string& name);
    void setEmail(const std::string& mail);
    void setRole(const std::string& r);
    void setDepartment(const std::string& dept);

    void setPassword(const std::string& plainPassword);
    bool verifyCredentials(const std::string& user, const std::string& plainPassword) const;
    bool verifyPassword(const std::string& plainPassword) const;

    std::string serialize() const;
    std::string toJson() const;
};

#endif
