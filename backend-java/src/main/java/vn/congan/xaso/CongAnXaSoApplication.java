package vn.congan.xaso;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class CongAnXaSoApplication {

    public static void main(String[] args) {
        SpringApplication.run(CongAnXaSoApplication.class, args);
    }
}
