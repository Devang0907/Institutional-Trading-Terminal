package com.example.user_service;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LimitOrderRepository extends JpaRepository<LimitOrder, UUID> {
    List<LimitOrder> findByUsernameAndStatusOrderByCreatedAt(String username, String status);
    List<LimitOrder> findByStatusOrderByCreatedAt(String status);
}
