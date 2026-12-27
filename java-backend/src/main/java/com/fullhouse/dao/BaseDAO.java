package com.fullhouse.dao;

import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

/**
 * Generic DAO interface demonstrating Java Generics + OOP Abstraction.
 */
public interface BaseDAO<T, ID> {
    Optional<T> findById(ID id) throws SQLException;
    List<T> findAll() throws SQLException;
}
