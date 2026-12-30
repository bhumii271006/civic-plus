package com.civicplus;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CivicPlusApplication {

    public static void main(String[] args) {
        SpringApplication.run(CivicPlusApplication.class, args);
    }
}
