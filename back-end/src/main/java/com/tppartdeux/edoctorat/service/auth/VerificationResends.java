package com.tppartdeux.edoctorat.service.auth;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Component
@Slf4j
public class VerificationResends {
    private final UserService users;
    private final TaskExecutor executor;
    private final Map<String, Integer> counts = new HashMap<>();
    private final ArrayDeque<Attempt> attempts = new ArrayDeque<>();
    private record Attempt(String address, String ip, long time) {}

    public VerificationResends(UserService users, @Qualifier("applicationTaskExecutor") TaskExecutor executor) {
        this.users = users;
        this.executor = executor;
    }

    public boolean submit(String email, String ip) {
        if (!reserve(email, ip)) return false;
        // Keep lookup and provider latency out of the public response.
        executor.execute(() -> {
            try {
                users.resendVerificationEmail(email);
            } catch (RuntimeException e) {
                log.warn("Renvoi de vérification impossible ({})", e.getClass().getSimpleName());
            }
        });
        return true;
    }

    private synchronized boolean reserve(String email, String ip) {
        long now = System.nanoTime();
        while (!attempts.isEmpty() && now - attempts.getFirst().time() >= TimeUnit.MINUTES.toNanos(1)) {
            var expired = attempts.removeFirst();
            counts.remove(expired.address());
            counts.computeIfPresent(expired.ip(), (key, n) -> n == 1 ? null : n - 1);
        }
        if (attempts.size() >= 1000 || counts.containsKey(email) || counts.getOrDefault(ip, 0) >= 10) {
            return false;
        }
        attempts.addLast(new Attempt(email, ip, now));
        counts.put(email, 1);
        counts.merge(ip, 1, Integer::sum);
        return true;
    }
}
