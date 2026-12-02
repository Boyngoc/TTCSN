package com.example.footballbooking.service;

import com.example.footballbooking.dto.admin.StatisticsResponse;

import java.time.LocalDate;

/**
 * Nghiệp vụ thống kê tổng quan cho Admin.
 */
public interface StatisticsService {

    StatisticsResponse getStatistics();

    StatisticsResponse getStatistics(LocalDate fromDate, LocalDate toDate);
}
