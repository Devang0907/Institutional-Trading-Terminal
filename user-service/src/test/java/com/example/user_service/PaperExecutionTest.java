package com.example.user_service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaperExecutionTest {
    final OrderRepository trades = mock(OrderRepository.class);
    final LimitOrderRepository limits = mock(LimitOrderRepository.class);
    final PaperExecution engine = new PaperExecution(trades, limits, mock(JdbcTemplate.class), BigDecimal.valueOf(500));
    final UUID id = UUID.randomUUID();

    LimitOrder pending(String side) {
        LimitOrder o = new LimitOrder();
        o.id = id;
        o.username = "trader";
        o.type = side;
        o.quantity = 2;
        o.limitPrice = 50;
        o.ticker = "AAPL";
        o.status = "PENDING";
        o.createdAt = Instant.now().minusSeconds(30);
        when(limits.findById(id)).thenReturn(Optional.of(o));
        return o;
    }

    @Test void buyAtBetterPriceFillsOnceAndRejectsLateCancellation() {
        LimitOrder order = pending("BUY");
        Order fill = new Order();
        fill.setId(12L);
        when(trades.save(any(Order.class))).thenReturn(fill);
        engine.match("trader", id, 51, Instant.now());
        engine.match("trader", id, 48, order.createdAt.minusSeconds(1));
        verifyNoInteractions(trades);
        engine.match("trader", id, 48, Instant.now());
        engine.match("trader", id, 48, Instant.now());
        verify(trades).save(argThat(o -> o.getPrice() == 48 && o.getQuantity() == 2));
        assertEquals("FILLED", order.status);
        assertEquals(12L, order.fillId);
        assertThrows(ResponseStatusException.class, () -> engine.cancel("trader", id));
    }

    @Test void cancelledSellCannotFillAndForeignOwnerCannotCancel() {
        LimitOrder order = pending("SELL");
        engine.match("trader", id, 49, Instant.now());
        assertThrows(ResponseStatusException.class, () -> engine.cancel("other", id));
        engine.cancel("trader", id);
        engine.match("trader", id, 51, Instant.now());
        assertEquals("CANCELLED", order.status);
        verifyNoInteractions(trades);
    }

    @Test void sellAtLimitFillsAndStaleQuotesAreIgnored() {
        LimitOrder order = pending("SELL");
        order.createdAt = Instant.now().minusSeconds(600);
        engine.match("trader", id, 51, Instant.now().minusSeconds(300));
        assertEquals("PENDING", order.status);
        when(trades.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));
        engine.match("trader", id, 50, Instant.now());
        assertEquals("FILLED", order.status);
    }

    @Test void pendingCommitmentsReduceAvailableCashAndShares() {
        LimitOrder reserved = pending("BUY");
        when(limits.findByUsernameAndStatusOrderByCreatedAt("trader","PENDING")).thenReturn(List.of(reserved));
        assertThrows(ResponseStatusException.class, () -> engine.market(new Order("AAPL", 5, 90d, "BUY", "trader")));
        reserved.type = "SELL";
        when(trades.findByUsername("trader")).thenReturn(List.of(new Order("AAPL", 3, 50d, "BUY", "trader")));
        assertThrows(ResponseStatusException.class, () -> engine.submit("trader", new PaperExecution.Request(UUID.randomUUID(), "AAPL", "SELL", 2, 100)));
    }
}
