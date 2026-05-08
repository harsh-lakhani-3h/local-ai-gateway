-- phpMyAdmin SQL Dump
-- version 5.2.1deb3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Mar 28, 2026 at 06:14 PM
-- Server version: 8.0.45-0ubuntu0.24.04.1
-- PHP Version: 8.3.6

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `llm_platform_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `chat_messages`
--
CREATE DATABASE IF NOT EXISTS llm_platform_db;
USE IF EXISTS llm_platform_db;


CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` int NOT NULL,
  `session_id` int NOT NULL,
  `role` enum('user','assistant','system') NOT NULL,
  `content` text NOT NULL,
  `token_count` int DEFAULT '0',
  `is_summary` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `chat_sessions`
--

CREATE TABLE IF NOT EXISTS `chat_sessions` (
  `id` int NOT NULL,
  `user_id` int NOT NULL,
  `template_id` int DEFAULT NULL,
  `title` varchar(255) DEFAULT 'New Chat',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `chat_templates`
--

CREATE TABLE IF NOT EXISTS `chat_templates` (
  `id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `system_instruction` text NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_by` int DEFAULT NULL,
  `created_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `documents`
--

CREATE TABLE IF NOT EXISTS `documents` (
  `id` int NOT NULL,
  `entity_id` int NOT NULL,
  `file_name` varchar(255) DEFAULT NULL,
  `file_type` varchar(50) DEFAULT NULL,
  `created_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `knowledge_entities`
--

CREATE TABLE IF NOT EXISTS `knowledge_entities` (
  `id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` enum('PERSON','ORGANIZATION') NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `created_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `node_configs`
--

CREATE TABLE IF NOT EXISTS `node_configs` (
  `id` int NOT NULL,
  `model_name` varchar(100) NOT NULL,
  `host` varchar(255) NOT NULL,
  `port` int NOT NULL,
  `max_load_capacity` int DEFAULT '10',
  `is_online` tinyint(1) DEFAULT '1',
  `supports_json_mode` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('USER','ADMIN','SUPER_ADMIN') DEFAULT 'USER',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `session_id` (`session_id`);

--
-- Indexes for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `template_id` (`template_id`);

--
-- Indexes for table `chat_templates`
--
ALTER TABLE `chat_templates`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `documents`
--
ALTER TABLE `documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `entity_id` (`entity_id`);

--
-- Indexes for table `knowledge_entities`
--
ALTER TABLE `knowledge_entities`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `node_configs`
--
ALTER TABLE `node_configs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `chat_messages`
--
ALTER TABLE `chat_messages`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `chat_templates`
--
ALTER TABLE `chat_templates`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `documents`
--
ALTER TABLE `documents`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `knowledge_entities`
--
ALTER TABLE `knowledge_entities`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `node_configs`
--
ALTER TABLE `node_configs`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

-- Seed default node config
-- Note: omit `created_at` so MySQL DEFAULT CURRENT_TIMESTAMP manages it.
INSERT INTO `node_configs` (`id`, `model_name`, `host`, `port`, `max_load_capacity`, `is_online`, `supports_json_mode`)
VALUES
  (1, 'llama3.2:3b', 'localhost', 8080, 1, 1, 0)
ON DUPLICATE KEY UPDATE
  `model_name` = VALUES(`model_name`),
  `host` = VALUES(`host`),
  `port` = VALUES(`port`),
  `max_load_capacity` = VALUES(`max_load_capacity`),
  `is_online` = VALUES(`is_online`),
  `supports_json_mode` = VALUES(`supports_json_mode`);

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

-- Seed default admin/user accounts
-- Note: omit `created_at` so MySQL DEFAULT CURRENT_TIMESTAMP manages it.
INSERT INTO `users` (`id`, `email`, `password_hash`, `role`)
VALUES
  (1, 'harsh123@gmail.com', '$2b$10$VzFFEa0c9PYqp09wiig2dugAO53ck62cYfubliUBONxsV1BrzW2T2', 'ADMIN'),
  (2, 'harsh@gmail.com',  '$2b$10$UfOJL1bpAvQqaRVzi/pQh.bAMlhm0mSFsc5f1tQnRiYOnj.zYkxry', 'USER')
ON DUPLICATE KEY UPDATE
  `password_hash` = VALUES(`password_hash`),
  `role` = VALUES(`role`);

--
-- Constraints for table `chat_messages`
--
ALTER TABLE `chat_messages`
  ADD CONSTRAINT `chat_messages_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `chat_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `chat_sessions`
--
ALTER TABLE `chat_sessions`
  ADD CONSTRAINT `chat_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `chat_sessions_ibfk_2` FOREIGN KEY (`template_id`) REFERENCES `chat_templates` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `documents`
--
ALTER TABLE `documents`
  ADD CONSTRAINT `documents_ibfk_1` FOREIGN KEY (`entity_id`) REFERENCES `knowledge_entities` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
